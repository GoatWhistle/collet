import re
from collections import Counter
from dataclasses import dataclass

from app.domain.reference import Catalog

WORD = re.compile(r"[a-zа-я]+")
STEM = 6


@dataclass(frozen=True, slots=True, kw_only=True)
class Vocabulary:
    operations: dict[str, str]
    machines: tuple[str, ...]
    elements: tuple[str, ...]
    steps: dict[str, str]
    route: dict[str, str]
    stems: dict[str, str]
    shared: dict[str, tuple[str, ...]]

    def operation_name(self, operation_id: str) -> str:
        return self.operations.get(operation_id, operation_id)


def normalize(text: str) -> str:
    return text.lower().replace("ё", "е")


def vocabulary(
    catalog: Catalog,
    elements: tuple[str, ...],
    route: tuple[tuple[str, str, str], ...],
) -> Vocabulary:
    words = {
        o.operation_id: {
            w[:STEM] for w in WORD.findall(normalize(f"{o.name} {o.method}")) if len(w) >= 5
        }
        for o in catalog.operations
    }
    counts = Counter(stem for stems in words.values() for stem in stems)
    stems = {
        stem: operation_id
        for operation_id, own in words.items()
        for stem in own
        if counts[stem] == 1
    }
    return Vocabulary(
        operations={o.operation_id: o.name for o in catalog.operations},
        machines=tuple(m.machine_id for m in catalog.machines),
        elements=elements,
        steps={number: operation_id for number, operation_id, _ in route},
        route={operation_id: machine_id for _, operation_id, machine_id in route},
        stems=stems,
        shared={
            stem: tuple(op for op, own in words.items() if stem in own)
            for stem, count in counts.items()
            if count > 1
        },
    )


def operations_in(text: str, vocab: Vocabulary) -> list[str]:
    found: list[str] = []
    for match in re.finditer(r"\bop\s*-?\s*(\d{2,3})\b|\b(\d{3})\b", normalize(text)):
        if match.group(1):
            found.append(f"OP{int(match.group(1)):02d}")
        elif (operation_id := vocab.steps.get(match.group(2))) is not None:
            found.append(operation_id)
    if not found:
        for word in WORD.findall(normalize(text)):
            operation_id = vocab.stems.get(word[:STEM]) if len(word) >= 5 else None
            if operation_id is not None:
                found.append(operation_id)
    return list(dict.fromkeys(found))


def machines_in(text: str) -> list[str]:
    pattern = r"\b(m\s*-?\s*\d{2}|q\s*-?\s*\d{2}|log\s*-?\s*\d{2}|м\s*-?\s*\d{2})\b"
    found = []
    for raw in re.findall(pattern, normalize(text)):
        compact = re.sub(r"[\s-]", "", raw).replace("м", "m").upper()
        found.append(compact)
    return list(dict.fromkeys(found))


def elements_in(text: str, vocab: Vocabulary) -> list[str]:
    upper = text.upper().replace("Н", "H").replace("Р", "P").replace("С", "C")
    named = [e for e in vocab.elements if any(ch.isdigit() for ch in e)]
    return [e for e in named if re.search(rf"(?<![\w-]){re.escape(e)}(?![\w-])", upper)]


def ambiguous_operations(text: str, vocab: Vocabulary) -> list[str]:
    found: list[str] = []
    for word in WORD.findall(normalize(text)):
        found.extend(vocab.shared.get(word[:STEM], ()) if len(word) >= 5 else ())
    return list(dict.fromkeys(found))
