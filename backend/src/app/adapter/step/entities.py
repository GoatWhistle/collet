from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Ref:
    target: int


type StepArg = str | float | Ref | None | list["StepArg"]


@dataclass(frozen=True, slots=True)
class Entity:
    entity_id: int
    kind: str
    args: list[StepArg]


class StepSyntaxError(ValueError):
    pass


def parse_entities(text: str) -> dict[int, Entity]:
    start = text.find("DATA;")
    if start < 0:
        raise StepSyntaxError("DATA section is missing")
    body = text[start + len("DATA;") :]
    entities: dict[int, Entity] = {}
    for statement in _statements(body):
        if not statement.startswith("#"):
            continue
        head, _, rest = statement.partition("=")
        rest = rest.strip()
        if rest.startswith("("):
            continue
        name_end = rest.find("(")
        if name_end <= 0:
            continue
        entity_id = int(head.strip()[1:])
        kind = rest[:name_end].strip()
        args, _ = _parse_list(rest, name_end)
        entities[entity_id] = Entity(entity_id=entity_id, kind=kind, args=args)
    return entities


def _statements(body: str) -> list[str]:
    parts: list[str] = []
    buffer: list[str] = []
    quoted = False
    for char in body:
        if char == "'":
            quoted = not quoted
        if char == ";" and not quoted:
            parts.append("".join(buffer).strip())
            buffer = []
            continue
        buffer.append(char)
    return parts


def _parse_list(text: str, index: int) -> tuple[list[StepArg], int]:
    items: list[StepArg] = []
    index += 1
    token: list[str] = []
    while index < len(text):
        char = text[index]
        if char == "'":
            closing = text.index("'", index + 1)
            items.append(text[index + 1 : closing])
            index = closing + 1
            continue
        if char == "(":
            nested, index = _parse_list(text, index)
            if token and "".join(token).strip():
                token = []
            items.append(nested)
            continue
        if char in ",)":
            raw = "".join(token).strip()
            if raw:
                items.append(_atom(raw))
            token = []
            if char == ")":
                return items, index + 1
            index += 1
            continue
        token.append(char)
        index += 1
    raise StepSyntaxError("Unbalanced parentheses")


def _atom(raw: str) -> StepArg:
    if raw.startswith("#"):
        return Ref(int(raw[1:]))
    if raw in ("$", "*"):
        return None
    if raw.startswith("."):
        return raw.strip(".")
    try:
        return float(raw)
    except ValueError:
        return raw
