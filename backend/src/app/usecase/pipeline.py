import time
from dataclasses import dataclass, replace

from app.domain.decision import resolve
from app.domain.errors import ReferenceNotSeeded
from app.domain.report import RunReport
from app.domain.route_graph import operation_links
from app.usecase.agents.documents import DocumentAgent
from app.usecase.agents.forecast import ForecastAgent
from app.usecase.case_folders import CaseFolders
from app.usecase.dto import DocumentFile, RunInputs, RunRecord
from app.usecase.forecast import TrainForecast
from app.usecase.interface import (
    CaseFileReader,
    Clock,
    DocumentRenderer,
    IdFactory,
    Logger,
    UnitOfWorkFactory,
)
from app.usecase.part_analysis import PartAnalysis
from app.usecase.planner import PlanningInput, RoutePlanner
from app.usecase.report_json import report_to_json
from app.usecase.run_questions import defaulted_questions, unknown_machines, verification_questions
from app.usecase.steplog import StepLog
from app.usecase.task_reader import TaskReader

COMPLETED = "completed"
AWAITING = "awaiting_decision"


@dataclass(frozen=True, slots=True, kw_only=True)
class PlannedRun:
    report: RunReport
    record: RunRecord
    documents: tuple[DocumentFile, ...]


class RunPipeline:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        analysis: PartAnalysis,
        tasks: TaskReader,
        folders: CaseFolders,
        files: CaseFileReader,
        renderer: DocumentRenderer,
        train: TrainForecast,
        clock: Clock,
        ids: IdFactory,
        logger: Logger,
    ) -> None:
        self._uow = uow
        self._analysis = analysis
        self._tasks = tasks
        self._folders = folders
        self._files = files
        self._renderer = renderer
        self._train = train
        self._clock = clock
        self._ids = ids
        self._logger = logger

    async def execute(self, inputs: RunInputs, parent_run_id: str | None = None) -> str:
        planned = await self.plan(inputs, parent_run_id=parent_run_id)
        await self.save(planned)
        return planned.record.run_id

    async def save(self, planned: PlannedRun, replace_existing: bool = False) -> None:
        async with self._uow() as uow:
            if replace_existing:
                await uow.runs.replace(planned.record, planned.documents)
            else:
                await uow.runs.save(planned.record, planned.documents)
            await uow.commit()
        self._logger.info(
            "run_saved",
            run_id=planned.record.run_id,
            part=planned.report.task.part_id,
            status=planned.report.status,
        )

    async def plan(
        self,
        inputs: RunInputs,
        run_id: str | None = None,
        parent_run_id: str | None = None,
    ) -> PlannedRun:
        async with self._uow() as uow:
            base_catalog = await uow.reference.catalog()
            history = await uow.machine_data.history()
            stored = await uow.models.latest()
        if base_catalog is None:
            raise ReferenceNotSeeded()
        if stored is None:
            stored = await self._train.execute()
        catalog = base_catalog.with_availability(inputs.availability).with_load(inputs.load)
        task = await self._tasks.read(inputs.task)
        requirements = self._files.requirements(
            await self._folders.table("requirements", inputs.requirements)
        )
        extra = (
            self._files.readings(await self._folders.table("readings", inputs.readings))
            if inputs.readings
            else ()
        )
        log = StepLog()
        questions = unknown_machines(base_catalog, inputs.availability)

        fc, ms = log.timed(
            lambda: ForecastAgent().run(stored, history, extra, task, base_catalog.machines)
        )
        forecast, fc_questions = fc
        questions.extend(fc_questions)
        log.add(
            "machines",
            ms,
            {f"risk_{r.machine_id}": f"{r.probability:.2f}" for r in forecast.risks}
            | {f"load_{m.machine_id}": f"{m.load_pct:.0f}" for m in catalog.machines}
            | {"model": forecast.model_version},
            ("A08", "A09", "A10_01", "load") if extra else ("A08", "A09", "load"),
            ("machine_risks", "machine_load"),
        )

        part = await self._analysis.run(inputs, catalog, task, requirements, log)
        catalog, elements, norms, geometry = part.catalog, part.elements, part.norms, part.geometry
        process = part.process
        questions.extend(part.questions)

        planned = RoutePlanner().plan(
            PlanningInput(
                catalog=catalog,
                task=task,
                elements=elements,
                matches=geometry.matches,
                risks={r.machine_id: r.probability for r in forecast.risks},
                directives=inputs.directives,
                chains=process.chains,
                setups=process.setups,
                part_order=process.order,
            ),
            log,
        )
        interactive = inputs.mode == "interactive"
        decisions = resolve(planned.decisions, planned.answers, interactive)
        status = AWAITING if any(d.pending for d in decisions) else COMPLETED
        questions.extend(planned.questions)
        questions.extend(verification_questions(planned))
        questions.extend(defaulted_questions(decisions))

        document_agent = DocumentAgent()
        route = planned.route
        trace, ms = log.timed(
            lambda: document_agent.trace(
                planned.elements, geometry.matches, route, planned.cards, forecast
            )
        )
        cards = document_agent.assign_sketch(planned.cards, planned.elements, route)
        control = next((c for c in cards if c.operation_id == catalog.roles.control), None)
        report = RunReport(
            run_id=run_id or self._ids(),
            parent_run_id=parent_run_id,
            created_at=self._clock(),
            status=status,
            mode=inputs.mode,
            task=task,
            requirements=part.requirements,
            availability=tuple(
                (m.machine_id, m.available, m.machine_id in inputs.availability)
                for m in catalog.machines
            ),
            load=tuple(
                (m.machine_id, m.load_pct, m.machine_id in inputs.load) for m in catalog.machines
            ),
            agents=(),
            norms=norms,
            geometry=geometry,
            forecast=forecast,
            steps=route.steps,
            blocked=route.blocked,
            cards=tuple(c for c in cards if c.operation_id != catalog.roles.control),
            control=control,
            questions=tuple(questions),
            trace=trace,
            checks=planned.checks,
            repairs=tuple(planned.state.events),
            directives=planned.outcomes,
            decisions=decisions,
            links=operation_links(planned.links, catalog),
        )
        documents: tuple[DocumentFile, ...] = ()
        if status == COMPLETED:
            started = time.perf_counter()
            documents = tuple(await self._renderer.render(report, part.shape))
            ms += int((time.perf_counter() - started) * 1000)
        pending = sum(1 for d in decisions if d.pending)
        log.add(
            "documents",
            ms,
            {
                "documents": len(documents),
                "questions": len(questions),
                "pending_decisions": pending,
            },
            ("route", "operation_cards", "machine_risks", "A07"),
            tuple(d.kind for d in documents) or ("waiting_for_engineer",),
        )
        final = replace(report, agents=tuple(log.steps))
        record = RunRecord(
            run_id=final.run_id,
            parent_run_id=parent_run_id,
            created_at=final.created_at,
            part_id=task.part_id,
            inputs=inputs,
            report=report_to_json(final),
            status=status,
        )
        return PlannedRun(report=final, record=record, documents=documents)
