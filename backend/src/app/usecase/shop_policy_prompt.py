import json

from app.domain.inference import JsonSchema
from app.domain.policy import OrderKind
from app.domain.reference import Catalog
from app.usecase.process_prompt import NORM_TOPICS

SYSTEM = (
    "You read the rule books of a CNC machining shop and turn them into data the planner "
    "uses. norms_text is the shop norms document (A04) as plain text, rules_text is the table "
    "that maps feature types to operations, and operations is the shop operation list (A05_02) "
    "with transitions (A05_03). norms: every norm or rule item of the document with its own id "
    "as written (for example N04 or U02), its section heading, its full text and the topic it "
    "governs. rules: every row of rules_text with rule_id, the feature type in lower case, "
    "precision_only when the rule applies only to precise elements, operation_ids in the order "
    "they run, and the rationale. roles: the operation that moves parts between workplaces "
    "(transport), the bench operation that removes burrs (deburr) and the final inspection "
    "(control); null when there is none. precision: the limits from the norms or rules below "
    "which an element counts as precise, as a diameter tolerance band in mm and a roughness Ra "
    "in um; null when the documents give none. order: every ordering the documents state between "
    "operations of the list. kind requires means the later operation cannot run without the "
    "earlier one (a rule chain, a note such as after OP50); kind order means the earlier one "
    "must come first when both are in the route (bases first, deburring after machining, final "
    "control last). Expand a rule that speaks about groups of operations into pairs of "
    "operation ids. source names the norm id, rule id or the operation whose note says it; "
    "reason is one short Russian sentence. Use only operation ids from the input."
)


def _nullable(kind: str) -> JsonSchema:
    return {"type": [kind, "null"]}


SHOP_POLICY_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["norms", "rules", "roles", "precision", "order"],
    "properties": {
        "norms": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["norm_id", "section", "text", "topic"],
                "properties": {
                    "norm_id": {"type": "string"},
                    "section": {"type": "string"},
                    "text": {"type": "string"},
                    "topic": {"type": "string", "enum": list(NORM_TOPICS)},
                },
            },
        },
        "rules": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": [
                    "rule_id",
                    "feature_type",
                    "precision_only",
                    "operation_ids",
                    "rationale",
                ],
                "properties": {
                    "rule_id": {"type": "string"},
                    "feature_type": {"type": "string"},
                    "precision_only": {"type": "boolean"},
                    "operation_ids": {"type": "array", "items": {"type": "string"}},
                    "rationale": {"type": "string"},
                },
            },
        },
        "roles": {
            "type": "object",
            "additionalProperties": False,
            "required": ["transport", "deburr", "control"],
            "properties": {
                "transport": _nullable("string"),
                "deburr": _nullable("string"),
                "control": _nullable("string"),
            },
        },
        "precision": {
            "type": "object",
            "additionalProperties": False,
            "required": ["diameter_tolerance_mm", "roughness_um"],
            "properties": {
                "diameter_tolerance_mm": _nullable("number"),
                "roughness_um": _nullable("number"),
            },
        },
        "order": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["before", "after", "kind", "source", "reason"],
                "properties": {
                    "before": {"type": "string"},
                    "after": {"type": "string"},
                    "kind": {"type": "string", "enum": [k.value for k in OrderKind]},
                    "source": {"type": "string"},
                    "reason": {"type": "string"},
                },
            },
        },
    },
}


def shop_policy_prompt(norms_text: str, rules_text: str, catalog: Catalog) -> str:
    return json.dumps(
        {
            "norms_text": norms_text,
            "rules_text": rules_text,
            "operations": [
                {
                    "operation_id": o.operation_id,
                    "name": o.name,
                    "method": o.method,
                    "control": o.control,
                    "note": o.note,
                    "transitions": [
                        {"transition_id": t.transition_id, "action": t.action}
                        for t in catalog.transitions_of(o)
                    ],
                }
                for o in catalog.operations
            ],
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )
