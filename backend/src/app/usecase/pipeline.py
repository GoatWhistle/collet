import time
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field, replace

from app.domain.errors import ReferenceNotSeeded
from app.domain.report import AgentStep, Question, RunReport
from app.usecase.agents.documents import DocumentAgent
from app.usecase.agents.forecast import ForecastAgent
from app.usecase.agents.geometry import GeometryAgent
from app.usecase.agents.requirements import RequirementsAgent
from app.usecase.agents.route import RouteAgent
from app.usecase.agents.transitions import TransitionAgent
from app.usecase.dto import RunInputs, RunRecord
from app.usecase.forecast import TrainForecast
from app.usecase.interface import (
    CaseFileReader,
    Clock,
    DocumentRenderer,
    IdFactory,
    Logger,
    StepModelReader,
    UnitOfWorkFactory,
)
from app.usecase.report_json import report_to_json


@dataclass(slots=True)
class StepLog:
    steps: list[AgentStep] = field(default_factory=list)

    def timed[**P, R](
        self, call: Callable[P, R], *args: P.args, **kwargs: P.kwargs
    ) -> tuple[R, int]:
        started = time.perf_counter()
        result = call(*args, **kwargs)
        return result, int((time.perf_counter() - started) * 1000)

    def add(
        self,
        agent: str,
        duration_ms: int,
        metrics: Mapping[str, object],
        consumed: tuple[str, ...],
        handoff: tuple[str, ...],
        iteration: int = 1,
    ) -> None:
        self.steps.append(
            AgentStep(
                agent=agent,
                iteration=iteration,
                duration_ms=duration_ms,
                metrics=tuple((k, str(v)) for k, v in metrics.items()),
                consumed=consumed,
                handoff=handoff,
            )
        )


class RunPipeline:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        step_reader: StepModelReader,
        files: CaseFileReader,
        renderer: DocumentRenderer,
        train: TrainForecast,
        clock: Clock,
        ids: IdFactory,
        logger: Logger,
    ) -> None:
        self._uow = uow
        self._step_reader = step_reader
        self._files = files
        self._renderer = renderer
        self._train = train
        self._clock = clock
        self._ids = ids
        self._logger = logger

    async def execute(self, inputs: RunInputs, parent_run_id: str | None = None) -> str:
        async with self._uow() as uow:
            base_catalog = await uow.reference.catalog()
            history = await uow.machine_data.history()
            stored = await uow.models.latest()
        if base_catalog is None:
            raise ReferenceNotSeeded()
        if stored is None:
            stored = await self._train.execute()
        catalog = base_catalog.with_availability(inputs.availability)
        task = self._files.task(inputs.task)
        requirements = self._files.requirements(inputs.requirements)
        extra = self._files.readings(inputs.readings) if inputs.readings else ()
        log = StepLog()
        known = {m.machine_id for m in base_catalog.machines}
        questions: list[Question] = [
            Question(
                topic="availability_unknown_machine",
                operation_id=None,
                text=f"В данных о доступности указан {machine_id}, которого нет в A05_01. "
                "Изменение не применено.",
            )
            for machine_id in inputs.availability
            if machine_id not in known
        ]

        norms, ms = log.timed(lambda: RequirementsAgent().run(catalog.norms))
        log.add("requirements", ms, {"norms": len(norms)}, ("A04",), ("norms",))

        shape, read_ms = log.timed(lambda: self._step_reader.read(inputs.step_text))
        geo, ms = log.timed(
            lambda: GeometryAgent().run(shape, requirements, task, inputs.step_name)
        )
        elements, geometry, geo_questions = geo
        questions.extend(geo_questions)
        matched = sum(1 for m in geometry.matches if m.status == "matched")
        log.add(
            "geometry",
            ms + read_ms,
            {
                "size": " x ".join(f"{v:g}" for v in geometry.size_mm),
                "elements": len(elements),
                "matched": matched,
                "extra_faces": len(geometry.extras),
            },
            ("A01", "A02", "A03"),
            ("part_card", "element_matches"),
        )

        fc, ms = log.timed(lambda: ForecastAgent().run(stored, history, extra, task))
        forecast, fc_questions = fc
        questions.extend(fc_questions)
        log.add(
            "forecast",
            ms,
            {f"risk_{r.machine_id}": f"{r.probability:.2f}" for r in forecast.risks}
            | {"model": forecast.model_version},
            ("A08", "A09", "A10_01") if extra else ("A08", "A09"),
            ("machine_risks",),
        )

        risks = {r.machine_id: r.probability for r in forecast.risks}
        route_agent, transition_agent = RouteAgent(), TransitionAgent()
        needs, need_questions = route_agent.needs(elements, catalog)
        questions.extend(need_questions)
        excluded: dict[tuple[str, str], str] = {}
        assignments = sum(len(o.machine_ids) for o in catalog.operations)
        for iteration in range(1, assignments + 2):
            planned, ms = log.timed(lambda: route_agent.plan(needs, catalog, task, risks, excluded))
            route, route_questions = planned
            log.add(
                "route",
                ms,
                {"operations": len(route.steps), "blocked": len(route.blocked)},
                ("norms", "part_card", "machine_risks", "A05"),
                ("route",),
                iteration,
            )
            checked, ms = log.timed(
                transition_agent.run, route, catalog, task, elements, geometry.matches
            )
            cards, failures = checked
            log.add(
                "transitions",
                ms,
                {"cards": len(cards), "returned_to_route": len(failures)},
                ("route", "A05_03", "A06"),
                ("operation_cards",) if not failures else ("rejected_assignments",),
                iteration,
            )
            if not failures:
                break
            excluded.update(failures)
        questions.extend(route_questions)
        for (operation_id, machine_id), reason in excluded.items():
            questions.append(
                Question(
                    topic="returned_by_transitions",
                    operation_id=operation_id,
                    text=f"{operation_id} на {machine_id} отклонена агентом переходов: {reason}",
                )
            )

        document_agent = DocumentAgent()
        trace, ms = log.timed(
            lambda: document_agent.trace(elements, geometry.matches, route, cards, forecast)
        )
        cards = document_agent.assign_sketch(cards, elements, route)
        control = next((c for c in cards if c.operation_id == "OP80"), None)
        run_id = self._ids()
        report = RunReport(
            run_id=run_id,
            parent_run_id=parent_run_id,
            created_at=self._clock(),
            task=task,
            requirements=requirements,
            availability=tuple(
                (m.machine_id, m.available, m.machine_id in inputs.availability)
                for m in catalog.machines
            ),
            agents=(),
            norms=norms,
            geometry=geometry,
            forecast=forecast,
            steps=route.steps,
            blocked=route.blocked,
            cards=tuple(c for c in cards if c.operation_id != "OP80"),
            control=control,
            questions=tuple(questions),
            trace=trace,
        )
        started = time.perf_counter()
        documents = await self._renderer.render(report, shape)
        ms += int((time.perf_counter() - started) * 1000)
        log.add(
            "documents",
            ms,
            {"documents": len(documents), "questions": len(questions)},
            ("route", "operation_cards", "machine_risks", "A07"),
            tuple(d.kind for d in documents),
        )
        final = replace(report, agents=tuple(log.steps))
        record = RunRecord(
            run_id=run_id,
            parent_run_id=parent_run_id,
            created_at=final.created_at,
            part_id=task.part_id,
            inputs=inputs,
            report=report_to_json(final),
        )
        async with self._uow() as uow:
            await uow.runs.save(record, documents)
            await uow.commit()
        self._logger.info("run_completed", run_id=run_id, part=task.part_id)
        return run_id
