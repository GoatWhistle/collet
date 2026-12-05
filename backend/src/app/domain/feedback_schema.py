from collections.abc import Mapping
from dataclasses import dataclass, field

from app.domain.directive import Directive, DirectiveKind, Objective
from app.domain.inference import JsonSchema
from app.domain.vocabulary import Vocabulary


@dataclass(slots=True, kw_only=True)
class Interpretation:
    directives: list[Directive] = field(default_factory=list)
    explain: list[str] = field(default_factory=list)
    issues: list[str] = field(default_factory=list)
    suggestions: list[str] = field(default_factory=list)
    overview: bool = False

    @property
    def understood(self) -> bool:
        return bool(self.directives or self.explain or self.overview)


NULLABLE = {"type": ["string", "null"]}
FEEDBACK_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["directives", "explain", "overview", "issues"],
    "properties": {
        "directives": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": [
                    "kind",
                    "operation_id",
                    "machine_id",
                    "element_id",
                    "other_operation_id",
                    "value",
                ],
                "properties": {
                    "kind": {"type": "string", "enum": [k.value for k in DirectiveKind]},
                    "operation_id": NULLABLE,
                    "machine_id": NULLABLE,
                    "element_id": NULLABLE,
                    "other_operation_id": NULLABLE,
                    "value": NULLABLE,
                },
            },
        },
        "explain": {"type": "array", "items": {"type": "string"}},
        "overview": {"type": "boolean"},
        "issues": {"type": "array", "items": {"type": "string"}},
    },
}


def interpretation_from_output(
    output: Mapping[str, object], vocab: Vocabulary, note: str
) -> Interpretation:
    result = Interpretation()
    for item in _list(output.get("directives")):
        if not isinstance(item, Mapping):
            continue
        directive = _directive(item, note)
        problem = _unknown(directive, vocab) if directive else "unknown kind"
        if directive is None or problem is not None:
            result.issues.append(f"Указание отклонено: {problem}.")
            continue
        result.directives.append(directive)
    result.explain = [
        op for op in _list(output.get("explain")) if isinstance(op, str) and op in vocab.operations
    ]
    result.overview = output.get("overview") is True
    result.issues.extend(
        text.strip()
        for text in _list(output.get("issues"))
        if isinstance(text, str) and text.strip()
    )
    return result


def _directive(item: Mapping[str, object], note: str) -> Directive | None:
    kind = item.get("kind")
    if not isinstance(kind, str) or kind not in DirectiveKind or kind == DirectiveKind.ANSWER:
        return None
    value = _text(item.get("value"))
    if kind == DirectiveKind.OBJECTIVE and value not in Objective:
        return None
    return Directive(
        kind=DirectiveKind(kind),
        operation_id=_upper(item.get("operation_id")),
        machine_id=_upper(item.get("machine_id")),
        element_id=_upper(item.get("element_id")),
        other_operation_id=_upper(item.get("other_operation_id")),
        value=value,
        origin="chat",
        note=note,
    )


def _unknown(directive: Directive, vocab: Vocabulary) -> str | None:
    for operation_id in (directive.operation_id, directive.other_operation_id):
        if operation_id is not None and operation_id not in vocab.operations:
            return f"операции {operation_id} нет в A05_02"
    if directive.machine_id is not None and directive.machine_id not in vocab.machines:
        return f"станка {directive.machine_id} нет в A05_01"
    if directive.element_id is not None and directive.element_id not in vocab.elements:
        return f"элемента {directive.element_id} нет в A02"
    return None


def _list(value: object) -> list[object]:
    return list(value) if isinstance(value, list) else []


def _text(value: object) -> str | None:
    return value.strip() if isinstance(value, str) and value.strip() else None


def _upper(value: object) -> str | None:
    text = _text(value)
    return text.upper() if text else None
