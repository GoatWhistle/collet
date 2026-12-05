import hashlib
import json
from dataclasses import dataclass
from enum import StrEnum
from typing import Any

from app.domain.errors import LanguageModelUnavailable, ModelFailure
from app.domain.extras import GROUPED_KINDS, ExtraFace
from app.domain.inference import Effort, JsonSchema, StructuredRequest, Tier
from app.domain.reference import Catalog
from app.usecase.interface import LanguageModel, Logger


class BlendAction(StrEnum):
    OPERATION = "operation"
    NO_WORK = "no_work"
    ENGINEER = "engineer"


@dataclass(frozen=True, slots=True, kw_only=True)
class BlendDecision:
    action: BlendAction
    operation_id: str | None
    reason: str

    @property
    def settled(self) -> bool:
        return self.action != BlendAction.ENGINEER


SYSTEM = (
    "You are the process engineer of a CNC machining shop. The input lists model faces that no "
    "A02 row asks for: chamfers, edge fillets, spheres, oblique planes, side cylinders and "
    "freeform faces, each with its size and the element it touches, plus the shop operations "
    "(A05_02), their transitions (A05_03) and resources (A06_01). Decide for every face what the "
    "shop does with it. operation: an existing operation produces it with its own transition and "
    "tool, for example a deburring bench operation breaks a small edge chamfer, or a cutter "
    "corner radius leaves the fillet; give that operation_id. no_work: the face comes out by "
    "itself from another feature and needs no separate step. engineer: the shop has no "
    "transition or tool for it, so the process engineer must decide. Choose operation only when "
    "a transition or a resource of that operation really fits the face. Use only ids from the "
    "input. reason: one short Russian sentence naming the transition or tool that decided it."
)

BLEND_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["faces"],
    "properties": {
        "faces": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["face_id", "action", "operation_id", "reason"],
                "properties": {
                    "face_id": {"type": "string"},
                    "action": {"type": "string", "enum": [a.value for a in BlendAction]},
                    "operation_id": {"type": ["string", "null"]},
                    "reason": {"type": "string"},
                },
            },
        }
    },
}


class BlendPlanner:
    def __init__(self, model: LanguageModel | None, logger: Logger) -> None:
        self._model = model
        self._logger = logger
        self._cache: dict[str, dict[str, BlendDecision]] = {}

    async def plan(
        self, extras: tuple[ExtraFace, ...], catalog: Catalog
    ) -> dict[str, BlendDecision]:
        faces = [e for e in extras if e.kind in GROUPED_KINDS]
        if not faces:
            return {}
        if self._model is None:
            raise LanguageModelUnavailable()
        prompt = _prompt(faces, catalog)
        key = hashlib.sha256(prompt.encode()).hexdigest()
        if key in self._cache:
            return self._cache[key]
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM,
                prompt=prompt,
                schema=BLEND_SCHEMA,
                tier=Tier.SMART,
                effort=Effort.LOW,
            )
        )
        decisions = _decisions(completion.output, faces, catalog)
        self._logger.info(
            "blends_decided",
            model=completion.usage.model,
            duration_ms=completion.usage.duration_ms,
            faces=len(decisions),
        )
        self._cache[key] = decisions
        return decisions


def _prompt(faces: list[ExtraFace], catalog: Catalog) -> str:
    return json.dumps(
        {
            "faces": [
                {
                    "face_id": f.face_id,
                    "kind": f.kind,
                    "detail": f.detail,
                    "touches": f.explained_by,
                }
                for f in faces
            ],
            "operations": [
                {
                    "operation_id": o.operation_id,
                    "name": o.name,
                    "note": o.note,
                    "transitions": [
                        {"transition_id": t.transition_id, "action": t.action, "tool_id": t.tool_id}
                        for t in catalog.transitions_of(o)
                    ],
                }
                for o in catalog.operations
            ],
            "resources": [
                {"resource_id": r.resource_id, "category": r.category, "description": r.description}
                for r in catalog.resources
            ],
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )


def _decisions(
    output: dict[str, Any], faces: list[ExtraFace], catalog: Catalog
) -> dict[str, BlendDecision]:
    answers = output.get("faces")
    if not isinstance(answers, list):
        raise ModelFailure("Language model failed: blend decisions are missing")
    known = {f.face_id for f in faces}
    result: dict[str, BlendDecision] = {}
    for answer in answers:
        if not isinstance(answer, dict) or answer.get("face_id") not in known:
            continue
        try:
            action = BlendAction(str(answer.get("action")))
        except ValueError:
            continue
        operation_id = answer.get("operation_id")
        if action == BlendAction.OPERATION and (
            not isinstance(operation_id, str) or catalog.operation(operation_id) is None
        ):
            action, operation_id = BlendAction.ENGINEER, None
        result[str(answer["face_id"])] = BlendDecision(
            action=action,
            operation_id=operation_id if action == BlendAction.OPERATION else None,
            reason=str(answer.get("reason") or ""),
        )
    return result
