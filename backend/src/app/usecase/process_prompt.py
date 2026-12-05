import json

from app.domain.inference import JsonSchema
from app.domain.part import Element
from app.domain.reference import Catalog

NORM_TOPICS = (
    "route_card",
    "operation_card",
    "control_card",
    "sketch_card",
    "setup_and_bases",
    "geometry_matching",
    "limits_and_tolerances",
    "machine_choice",
    "operation_numbering",
    "scope_limits",
    "file_format",
    "failure_features",
    "failure_labels",
    "train_test_split",
    "forecast_scope",
    "general",
)

SYSTEM = (
    "You are the process engineer of a CNC machining shop. The input holds the A02 elements of "
    "one part, the shop operations (A05_02) with their transitions (A05_03), the resources "
    "(A06_01), the shop feature rules and the shop norms (A04). Decide three things and use "
    "only ids from the input. elements: for every element_id the chains of operations that "
    "produce it, best first, ordered as they run on the part; add an alternative chain only when "
    "the shop really offers one. Follow the feature rules when one fits and put its rule_id; a "
    "rule fits when its feature_type or its rationale covers the element, so a datum named in a "
    'rationale takes that rule. Otherwise rule_id is "llm". A precise element (precise=true) '
    "needs the chain a rule marks as precision_only. Datum planes and the overall size are "
    "produced by the operations that face and contour the blank. Choose chains by the kind of "
    "feature and never drop one because a tool size, a tool length or a machine does not fit: "
    "the planner checks tools and machines and reports the gap. Only an element no operation "
    "of the shop is meant for gets an empty chain list. setups: for every operation, how the part is held: "
    "fixture_ids from the resources whose kind is fixture, and one Russian sentence "
    "naming the datums the part rests on and the clamps, as a shop setup card says it; a "
    "re-setup operation names the face it now rests on. order: the orderings this part adds to "
    "the shop rules: the operation that produces a datum comes before every operation of an "
    "element measured from that datum (see bases in the rows), and an operation whose transition "
    "text mentions an element comes after the operation that produces that element; datum is "
    "true for the orderings that come from a datum. Every "
    "reason and text is short Russian without markdown."
)


PROCESS_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["elements", "setups", "order"],
    "properties": {
        "elements": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["element_id", "chains"],
                "properties": {
                    "element_id": {"type": "string"},
                    "chains": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "additionalProperties": False,
                            "required": ["operation_ids", "rule_id", "reason"],
                            "properties": {
                                "operation_ids": {"type": "array", "items": {"type": "string"}},
                                "rule_id": {"type": "string"},
                                "reason": {"type": "string"},
                            },
                        },
                    },
                },
            },
        },
        "setups": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["operation_id", "fixture_ids", "text"],
                "properties": {
                    "operation_id": {"type": "string"},
                    "fixture_ids": {"type": "array", "items": {"type": "string"}},
                    "text": {"type": "string"},
                },
            },
        },
        "order": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["before", "after", "datum", "reason"],
                "properties": {
                    "before": {"type": "string"},
                    "after": {"type": "string"},
                    "datum": {"type": "boolean"},
                    "reason": {"type": "string"},
                },
            },
        },
    },
}


def process_prompt(elements: tuple[Element, ...], catalog: Catalog) -> str:
    return json.dumps(
        {
            "elements": [
                {
                    "element_id": e.element_id,
                    "feature_type": e.feature_type,
                    "precise": e.precise,
                    "rows": [
                        {
                            "feature_type": r.feature_type,
                            "locator": r.locator,
                            "parameter": r.parameter,
                            "nominal": r.nominal,
                            "limits": r.limits,
                            "bases": r.reference_bases,
                            "note": r.note,
                        }
                        for r in e.requirements
                    ],
                }
                for e in elements
            ],
            "operations": [
                {
                    "operation_id": o.operation_id,
                    "name": o.name,
                    "method": o.method,
                    "machine_ids": o.machine_ids,
                    "control": o.control,
                    "note": o.note,
                    "transitions": [
                        {
                            "transition_id": t.transition_id,
                            "action": t.action,
                            "tool_id": t.tool_id,
                            "fixture_ids": t.fixture_ids,
                        }
                        for t in catalog.transitions_of(o)
                    ],
                }
                for o in catalog.operations
            ],
            "resources": [
                {
                    "resource_id": r.resource_id,
                    "category": r.category,
                    "description": r.description,
                    "kind": catalog.policy.tool_kind(r.resource_id).value,
                }
                for r in catalog.resources
            ],
            "feature_rules": [
                {
                    "rule_id": r.rule_id,
                    "feature_type": r.feature_type,
                    "precision_only": r.precision_only,
                    "operation_ids": r.operation_ids,
                    "rationale": r.rationale,
                }
                for r in catalog.rules
            ],
            "norms": [
                {"norm_id": n.norm_id, "section": n.section, "text": n.text} for n in catalog.norms
            ],
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )
