import hashlib
from dataclasses import dataclass
from typing import Any

from app.domain.errors import LanguageModelUnavailable, ModelFailure
from app.domain.geometry import Shape
from app.domain.inference import Effort, StructuredRequest, Tier
from app.domain.part import Element, Measure, Strategy
from app.usecase.interface import LanguageModel, Logger
from app.usecase.matching_prompt import MATCHING_SCHEMA, SYSTEM, matching_prompt

NO_ANSWER = "Модель не сопоставила этот элемент."


@dataclass(frozen=True, slots=True, kw_only=True)
class ElementPlan:
    strategy: Strategy
    face_ids: tuple[str, ...]
    reason: str
    feature_type: str = ""


@dataclass(frozen=True, slots=True, kw_only=True)
class RowReading:
    measure: Measure
    upper_limit: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class MatchPlan:
    elements: dict[str, ElementPlan]
    rows: dict[str, RowReading]
    model: str
    cached: bool


class FeatureMatcher:
    def __init__(self, model: LanguageModel | None, logger: Logger) -> None:
        self._model = model
        self._logger = logger
        self._cache: dict[str, MatchPlan] = {}

    async def plan(self, elements: tuple[Element, ...], shape: Shape) -> MatchPlan:
        if self._model is None:
            raise LanguageModelUnavailable()
        prompt = matching_prompt(elements, shape)
        key = hashlib.sha256(prompt.encode()).hexdigest()
        if key in self._cache:
            stored = self._cache[key]
            return MatchPlan(
                elements=stored.elements, rows=stored.rows, model=stored.model, cached=True
            )
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM,
                prompt=prompt,
                schema=MATCHING_SCHEMA,
                tier=Tier.SMART,
                effort=Effort.LOW,
            )
        )
        plans = _plans(completion.output, elements, shape)
        rows = _rows(completion.output, elements)
        self._logger.info(
            "features_matched",
            model=completion.usage.model,
            duration_ms=completion.usage.duration_ms,
            elements=len(plans),
        )
        plan = MatchPlan(elements=plans, rows=rows, model=completion.usage.model, cached=False)
        self._cache[key] = plan
        return plan


def _plans(
    output: dict[str, Any], elements: tuple[Element, ...], shape: Shape
) -> dict[str, ElementPlan]:
    answers = output.get("elements")
    if not isinstance(answers, list):
        raise ModelFailure("Language model failed: matching has no elements")
    known = {f.face_id for f in shape.planes} | {f.face_id for f in shape.cylinders}
    known |= {f.face_id for f in shape.surfaces}
    plans: dict[str, ElementPlan] = {}
    for answer in answers:
        if not isinstance(answer, dict):
            continue
        try:
            strategy = Strategy(str(answer.get("strategy")))
        except ValueError:
            continue
        faces = answer.get("face_ids")
        plans[str(answer.get("element_id"))] = ElementPlan(
            strategy=strategy,
            face_ids=tuple(f for f in faces if f in known) if isinstance(faces, list) else (),
            reason=str(answer.get("reason") or ""),
            feature_type=str(answer.get("feature_type") or ""),
        )
    return {
        e.element_id: plans.get(e.element_id)
        or ElementPlan(strategy=Strategy.ABSENT, face_ids=(), reason=NO_ANSWER)
        for e in elements
    }


def _rows(output: dict[str, Any], elements: tuple[Element, ...]) -> dict[str, RowReading]:
    known = {r.requirement_id for e in elements for r in e.requirements}
    measures = {m.value for m in Measure}
    rows: dict[str, RowReading] = {}
    for answer in output.get("elements") or ():
        if not isinstance(answer, dict):
            continue
        for row in answer.get("rows") or ():
            if (
                isinstance(row, dict)
                and row.get("requirement_id") in known
                and row.get("measure") in measures
            ):
                rows[str(row["requirement_id"])] = RowReading(
                    measure=Measure(str(row["measure"])), upper_limit=bool(row.get("upper_limit"))
                )
    return rows
