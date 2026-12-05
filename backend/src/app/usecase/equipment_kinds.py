import json
from dataclasses import replace
from typing import Any

from app.domain.errors import LanguageModelUnavailable, ModelFailure
from app.domain.inference import Effort, JsonSchema, StructuredRequest, Tier
from app.domain.policy import (
    MachineKind,
    MachineRole,
    ShopPolicy,
    ToolFamily,
    ToolKind,
    ToolRole,
    ToolShape,
)
from app.domain.reference import Catalog
from app.usecase.interface import LanguageModel

SYSTEM = (
    "You classify the equipment of a CNC machining shop for the planner and for its 3D views. "
    "machines: every machine with its kind: mill (3-axis milling centre), mill5 (5-axis), "
    "lathe, drill (drilling machine), inspection (control table, CMM station) or transport "
    "(cart or conveyor that moves parts). resources: every resource with kind (what it does in "
    "a transition), family (cutting tools, holders, fixtures or instruments that measure or "
    "inspect), shape (the closest of the listed 3D shapes) and holds (the tool ids a holder "
    "carries, empty otherwise). Use only ids from the input."
)


def _enum(values: list[str]) -> JsonSchema:
    return {"type": "string", "enum": values}


EQUIPMENT_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["machines", "resources"],
    "properties": {
        "machines": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["machine_id", "kind"],
                "properties": {
                    "machine_id": {"type": "string"},
                    "kind": _enum([k.value for k in MachineKind]),
                },
            },
        },
        "resources": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["resource_id", "kind", "family", "shape", "holds"],
                "properties": {
                    "resource_id": {"type": "string"},
                    "kind": _enum([k.value for k in ToolKind]),
                    "family": _enum([f.value for f in ToolFamily]),
                    "shape": _enum([s.value for s in ToolShape]),
                    "holds": {"type": "array", "items": {"type": "string"}},
                },
            },
        },
    },
}


class EquipmentClassifier:
    def __init__(self, model: LanguageModel | None) -> None:
        self._model = model

    async def classify(self, catalog: Catalog) -> ShopPolicy:
        if self._model is None:
            raise LanguageModelUnavailable()
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM,
                prompt=_prompt(catalog),
                schema=EQUIPMENT_SCHEMA,
                tier=Tier.FAST,
                effort=Effort.LOW,
            )
        )
        return _merged(completion.output, catalog)


def _prompt(catalog: Catalog) -> str:
    return json.dumps(
        {
            "machines": [
                {
                    "machine_id": m.machine_id,
                    "model": m.model,
                    "equipment_type": m.equipment_type,
                    "cnc_type": m.cnc_type,
                    "operations": [
                        o.name for o in catalog.operations if o.operation_id in m.operation_ids
                    ],
                    "tool_slots": m.tool_slots,
                }
                for m in catalog.machines
            ],
            "resources": [
                {
                    "resource_id": r.resource_id,
                    "category": r.category,
                    "description": r.description,
                    "diameter_mm": r.diameter_mm,
                    "work_length_mm": r.work_length_mm,
                    "note": r.note,
                }
                for r in catalog.resources
            ],
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )


def _merged(output: dict[str, Any], catalog: Catalog) -> ShopPolicy:
    machines = output.get("machines")
    resources = output.get("resources")
    if not isinstance(machines, list) or not isinstance(resources, list):
        raise ModelFailure("Language model failed: equipment classes are missing")
    known = {r.resource_id for r in catalog.resources}
    return replace(
        catalog.policy,
        machines=tuple(
            MachineRole(machine_id=str(m["machine_id"]), kind=MachineKind(str(m["kind"])))
            for m in machines
            if isinstance(m, dict)
            and catalog.machine(str(m.get("machine_id"))) is not None
            and m.get("kind") in {k.value for k in MachineKind}
        ),
        tools=tuple(
            ToolRole(
                resource_id=str(r["resource_id"]),
                kind=ToolKind(str(r["kind"])),
                family=ToolFamily(str(r["family"])),
                shape=ToolShape(str(r["shape"])),
                holds=tuple(str(h) for h in r.get("holds") or () if h in known),
            )
            for r in resources
            if isinstance(r, dict)
            and r.get("resource_id") in known
            and r.get("kind") in {k.value for k in ToolKind}
            and r.get("family") in {f.value for f in ToolFamily}
            and r.get("shape") in {s.value for s in ToolShape}
        ),
    )
