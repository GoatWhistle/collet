import json

from app.domain.briefing import BRIEFING_SCHEMA, briefing_from_output
from app.domain.errors import LanguageModelUnavailable, RunNotFound
from app.domain.inference import Effort, StructuredRequest, Tier
from app.usecase.dto import JsonObject, JsonValue, StoredBriefing
from app.usecase.interface import Clock, LanguageModel, Logger, UnitOfWorkFactory

SYSTEM = (
    "You are a senior process engineer in a CNC machining shop. The input is a machining route "
    "that a planning system built for one part: operations in order, the machine chosen for "
    "each, reason codes, rejected machines, failure risk per machine, operations left without "
    "a machine and open questions. Explain the route to a colleague who will approve it. "
    "Write in Russian, in short plain sentences, without markdown, lists, emoji or dashes used "
    "as separators. Use only facts from the input and never invent machines, operations, tools "
    "or numbers. Prefer words to numbers: give a number only when the decision depends on it. "
    "summary: two or three sentences on how the part travels through the shop and whether the "
    "route is ready for the shop. stations: one entry per machine_id of the route, in route "
    "order, one or two sentences on what happens to the part there and why this machine was "
    "chosen. attention: up to three short items that need the engineer's decision, such as "
    "operations without a machine, medium or high failure risk and open questions; an empty "
    "list when nothing needs attention."
)


class RouteBriefing:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        model: LanguageModel | None,
        clock: Clock,
        logger: Logger,
    ) -> None:
        self._uow = uow
        self._model = model
        self._clock = clock
        self._logger = logger

    async def get(self, run_id: str) -> StoredBriefing | None:
        async with self._uow() as uow:
            if await uow.runs.report(run_id) is None:
                raise RunNotFound()
            return await uow.briefings.get(run_id)

    async def generate(self, run_id: str) -> StoredBriefing:
        async with self._uow() as uow:
            report = await uow.runs.report(run_id)
        if report is None:
            raise RunNotFound()
        if self._model is None:
            raise LanguageModelUnavailable()
        digest = route_digest(report)
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM,
                prompt=json.dumps(digest, ensure_ascii=False),
                schema=BRIEFING_SCHEMA,
                tier=Tier.SMART,
                effort=Effort.HIGH,
            )
        )
        machine_ids = {str(step.get("machine_id")) for step in _items(report, "steps")}
        stored = StoredBriefing(
            run_id=run_id,
            created_at=self._clock(),
            model=completion.usage.model,
            briefing=briefing_from_output(completion.output, machine_ids),
        )
        async with self._uow() as uow:
            await uow.briefings.save(stored)
            await uow.commit()
        self._logger.info(
            "briefing_generated",
            run_id=run_id,
            model=completion.usage.model,
            duration_ms=completion.usage.duration_ms,
        )
        return stored


def route_digest(report: JsonObject) -> JsonObject:
    task = report.get("task")
    task_fields = ("part_id", "name", "material", "batch", "elements")
    return {
        "part": {k: task.get(k) for k in task_fields} if isinstance(task, dict) else {},
        "route": [_step_digest(step) for step in _items(report, "steps")],
        "operations_without_machine": [
            {"operation": b.get("name"), "reason": b.get("reason")}
            for b in _items(report, "blocked")
        ],
        "unavailable_machines": [
            row[0] for row in _rows(report, "availability") if len(row) >= 2 and row[1] is False
        ],
        "failure_risk": [
            {
                "machine_id": r.get("machine_id"),
                "level": r.get("level"),
                "probability": r.get("probability"),
            }
            for r in _items(_object(report, "forecast"), "risks")
        ],
        "open_questions": [q.get("text") for q in _items(report, "questions")],
    }


def _step_digest(step: JsonObject) -> JsonValue:
    return {
        "operation": step.get("name"),
        "kind": step.get("kind"),
        "machine_id": step.get("machine_id"),
        "workplace": step.get("workplace"),
        "elements": step.get("element_ids"),
        "reason": step.get("reason"),
        "rejected_machines": [
            {"machine_id": c.get("machine_id"), "because": c.get("rejected_because")}
            for c in _items(step, "candidates")
            if c.get("eligible") is False
        ],
    }


def _object(report: JsonObject, key: str) -> JsonObject:
    value = report.get(key)
    return value if isinstance(value, dict) else {}


def _items(report: JsonObject, key: str) -> list[JsonObject]:
    value = report.get(key)
    return [item for item in value if isinstance(item, dict)] if isinstance(value, list) else []


def _rows(report: JsonObject, key: str) -> list[list[JsonValue]]:
    value = report.get(key)
    return [row for row in value if isinstance(row, list)] if isinstance(value, list) else []
