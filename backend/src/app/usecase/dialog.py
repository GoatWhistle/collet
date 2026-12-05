import json
from dataclasses import dataclass, replace

from app.domain.decision import answer_directives
from app.domain.directive import merge_directives
from app.domain.errors import ModelFailure, OptionNotFound, RunNotFound
from app.domain.feedback import Interpretation, interpret
from app.domain.feedback_schema import FEEDBACK_SCHEMA, interpretation_from_output
from app.domain.inference import Effort, StructuredRequest, Tier
from app.domain.vocabulary import Vocabulary, vocabulary
from app.usecase.dialog_reply import changes, compose, describe, explain_step, items, route_of
from app.usecase.dialog_state import decision_in, outcomes_for
from app.usecase.directive_json import directives_to_json
from app.usecase.dto import JsonObject, RunRecord, StoredMessage
from app.usecase.interface import Clock, IdFactory, LanguageModel, Logger, UnitOfWorkFactory
from app.usecase.pipeline import RunPipeline
from app.usecase.route_summary import HELP, examples, overview

SYSTEM = (
    "You translate a process engineer's feedback about a CNC machining route into directives "
    "for a deterministic planner. Use only ids from the context. Directive kinds: forbid_machine "
    "(machine_id, optional operation_id), pin_machine (operation_id, machine_id), skip_operation "
    "(operation_id), restore_operation (operation_id), exclude_element (element_id), order "
    "(operation_id must come before other_operation_id), accept_risk (machine_id, optional "
    "operation_id), objective (value: balanced, risk or setups), clear (remove earlier "
    "directives matching the given ids; no ids removes all). Put operation ids the engineer "
    "asks to justify into explain. Set overview to true when the engineer asks what happens in "
    "the route or to explain it as a whole. When the request is ambiguous or unsupported, add a short "
    "Russian question to issues instead of guessing."
)


@dataclass(frozen=True, slots=True, kw_only=True)
class DialogTurn:
    messages: tuple[StoredMessage, ...]
    run_id: str


class PlanDialog:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        pipeline: RunPipeline,
        model: LanguageModel | None,
        clock: Clock,
        ids: IdFactory,
        logger: Logger,
    ) -> None:
        self._uow = uow
        self._pipeline = pipeline
        self._model = model
        self._clock = clock
        self._ids = ids
        self._logger = logger

    async def thread(self, run_id: str) -> list[StoredMessage]:
        async with self._uow() as uow:
            lineage = await uow.runs.lineage(run_id)
            if not lineage:
                raise RunNotFound()
            return await uow.messages.thread(lineage[0])

    async def send(self, run_id: str, text: str) -> DialogTurn:
        record, thread_id, catalog_vocab = await self._context(run_id)
        interpretation, interpreter = await self._interpret(text, catalog_vocab)
        explanations = [explain_step(record.report, op) for op in interpretation.explain]
        if interpretation.overview:
            explanations.insert(0, overview(record.report))
        if not interpretation.understood and not interpretation.suggestions:
            interpretation.suggestions.extend(examples(record.report))
            interpretation.issues.append(HELP)
        result_run_id = run_id
        moved: list[JsonObject] = []
        outcomes: list[JsonObject] = []
        after: JsonObject | None = None
        if interpretation.directives:
            merged = merge_directives(record.inputs.directives, interpretation.directives)
            planned = await self._pipeline.plan(
                replace(record.inputs, directives=merged), parent_run_id=run_id
            )
            outcomes = outcomes_for(interpretation.directives, planned.record.report)
            rejected = [
                d
                for d, o in zip(interpretation.directives, outcomes, strict=True)
                if o["status"] == "rejected"
            ]
            if rejected:
                accepted = [d for d in interpretation.directives if d not in rejected]
                merged = merge_directives(record.inputs.directives, accepted)
                planned = await self._pipeline.plan(
                    replace(record.inputs, directives=merged), parent_run_id=run_id
                )
            if merged != record.inputs.directives:
                after = planned.record.report
                moved = changes(record.report, after)
                await self._pipeline.save(planned)
                result_run_id = planned.record.run_id
        body = compose(
            [describe(d) for d in interpretation.directives],
            [o for o in outcomes if o.get("text")],
            moved,
            after,
            explanations,
            interpretation.issues,
        )
        payload: JsonObject = {
            "interpreter": interpreter,
            "directives": directives_to_json(tuple(interpretation.directives)),
            "outcomes": list(outcomes),
            "changes": list(moved),
            "issues": list(interpretation.issues),
            "suggestions": list(interpretation.suggestions),
            "result_run_id": result_run_id if result_run_id != run_id else None,
        }
        return await self._store(thread_id, run_id, text, body, payload, result_run_id)

    async def answer(self, run_id: str, decision_id: str, option_id: str) -> DialogTurn:
        record, thread_id, _ = await self._context(run_id)
        decision = decision_in(record.report, decision_id)
        option = decision.option(option_id)
        if option is None:
            raise OptionNotFound()
        directives = merge_directives(record.inputs.directives, answer_directives(decision, option))
        inputs = replace(record.inputs, directives=directives)
        planned = await self._pipeline.plan(
            inputs, run_id=run_id, parent_run_id=record.parent_run_id
        )
        await self._pipeline.save(planned, replace_existing=True)
        after = planned.record.report
        moved = changes(record.report, after)
        status = (
            "Маршрут согласован, карты оформлены."
            if planned.report.status == "completed"
            else "Остались вопросы, карты будут оформлены после ответа."
        )
        body = compose([f"выбор «{option.label}»"], [], moved, after, [status], [])
        payload: JsonObject = {
            "interpreter": "decision",
            "decision_id": decision_id,
            "option_id": option_id,
            "changes": list(moved),
            "result_run_id": None,
        }
        question = f"{decision.question} Выбор: {option.label}."
        return await self._store(thread_id, run_id, question, body, payload, run_id)

    async def _context(self, run_id: str) -> tuple[RunRecord, str, Vocabulary]:
        async with self._uow() as uow:
            record = await uow.runs.get(run_id)
            lineage = await uow.runs.lineage(run_id)
            catalog = await uow.reference.catalog()
        if record is None or not lineage:
            raise RunNotFound()
        elements = tuple(
            dict.fromkeys(str(r.get("element_id")) for r in items(record.report, "requirements"))
        )
        vocab = vocabulary(catalog, elements, route_of(record.report)) if catalog else None
        if vocab is None:
            raise RunNotFound()
        return record, lineage[0], vocab

    async def _interpret(self, text: str, vocab: Vocabulary) -> tuple[Interpretation, str]:
        if self._model is None:
            return interpret(text, vocab), "rules"
        context = {
            "operations": vocab.operations,
            "machines": list(vocab.machines),
            "elements": list(vocab.elements),
            "route": [{"operation_id": op, "machine_id": m} for op, m in vocab.route.items()],
            "message": text,
        }
        try:
            completion = await self._model.complete(
                StructuredRequest(
                    system=SYSTEM,
                    prompt=json.dumps(context, ensure_ascii=False),
                    schema=FEEDBACK_SCHEMA,
                    tier=Tier.FAST,
                    effort=Effort.LOW,
                )
            )
        except ModelFailure as error:
            self._logger.warning("feedback_model_failed", detail=error.message)
            return interpret(text, vocab), "rules"
        return interpretation_from_output(
            completion.output, vocab, text[:200]
        ), completion.usage.model

    async def _store(
        self,
        thread_id: str,
        run_id: str,
        text: str,
        body: str,
        payload: JsonObject,
        result_run_id: str,
    ) -> DialogTurn:
        now = self._clock()
        user = StoredMessage(
            message_id=self._ids(),
            thread_id=thread_id,
            run_id=run_id,
            created_at=now,
            role="engineer",
            body=text,
            payload={},
        )
        agent = StoredMessage(
            message_id=self._ids(),
            thread_id=thread_id,
            run_id=run_id,
            created_at=now,
            role="agent",
            body=body,
            payload=payload,
        )
        async with self._uow() as uow:
            await uow.messages.add(user)
            await uow.messages.add(agent)
            await uow.commit()
        self._logger.info("dialog_turn", run_id=run_id, result_run_id=result_run_id)
        return DialogTurn(messages=(user, agent), run_id=result_run_id)
