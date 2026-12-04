from app.domain.directive import Directive, DirectiveKind
from app.usecase.dto import JsonValue

FIELDS = ("operation_id", "machine_id", "element_id", "other_operation_id", "value")


def directives_to_json(directives: tuple[Directive, ...]) -> list[JsonValue]:
    return [
        {
            "kind": d.kind.value,
            "operation_id": d.operation_id,
            "machine_id": d.machine_id,
            "element_id": d.element_id,
            "other_operation_id": d.other_operation_id,
            "value": d.value,
            "origin": d.origin,
            "note": d.note,
        }
        for d in directives
    ]


def directives_from_json(rows: object) -> tuple[Directive, ...]:
    if not isinstance(rows, list):
        return ()
    result: list[Directive] = []
    for row in rows:
        if not isinstance(row, dict) or row.get("kind") not in DirectiveKind:
            continue
        values = {name: _text(row.get(name)) for name in FIELDS}
        result.append(
            Directive(
                kind=DirectiveKind(row["kind"]),
                operation_id=values["operation_id"],
                machine_id=values["machine_id"],
                element_id=values["element_id"],
                other_operation_id=values["other_operation_id"],
                value=values["value"],
                origin=_text(row.get("origin")) or "chat",
                note=_text(row.get("note")) or "",
            )
        )
    return tuple(result)


def _text(value: object) -> str | None:
    return value if isinstance(value, str) else None
