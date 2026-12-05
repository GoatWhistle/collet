import hashlib
from dataclasses import dataclass
from typing import Any

from app.domain.errors import LanguageModelUnavailable, ModelFailure
from app.domain.geometry import Shape
from app.domain.inference import Effort, StructuredRequest, Tier
from app.domain.part import Element, Strategy
from app.usecase.interface import LanguageModel, Logger
from app.usecase.matching_prompt import MATCHING_SCHEMA, SYSTEM, matching_prompt

NO_ANSWER = "Модель не сопоставила этот элемент."


@dataclass(frozen=True, slots=True, kw_only=True)
class ElementPlan:
    strategy: Strategy
    face_ids: tuple[str, ...]
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class MatchPlan:
    elements: dict[str, ElementPlan]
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
            return MatchPlan(elements=stored.elements, model=stored.model, cached=True)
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
        self._logger.info(
            "features_matched",
            model=completion.usage.model,
            duration_ms=completion.usage.duration_ms,
            elements=len(plans),
        )
        plan = MatchPlan(elements=plans, model=completion.usage.model, cached=False)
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
        )
    return {
        e.element_id: plans.get(e.element_id)
        or ElementPlan(strategy=Strategy.ABSENT, face_ids=(), reason=NO_ANSWER)
        for e in elements
    }
