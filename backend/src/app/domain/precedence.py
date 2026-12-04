import heapq
import re
from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum
from itertools import pairwise

from app.domain.part import Element
from app.domain.reference import Catalog
from app.domain.route import (
    CONTROL_OPERATION,
    DEBURR_OPERATION,
    TRANSPORT_OPERATION,
    OperationNeed,
    operation_order,
)

AFTER_NOTE = re.compile(r"после\s+(OP\d+)", re.IGNORECASE)
BASE_WORDS = re.compile(r"(?:[Пп]оверхност|[Пп]лоскост)\w*\s+([ABCА](?:\s*(?:,|и)\s*[ABCА])*)\b")
ELEMENT_ID = re.compile(r"\b([A-Z]\d{2})\b")
FINISHING = (DEBURR_OPERATION, CONTROL_OPERATION, TRANSPORT_OPERATION)


class PrecedenceKind(StrEnum):
    REQUIRES = "requires"
    ORDER = "order"


@dataclass(frozen=True, slots=True, kw_only=True)
class Precedence:
    before: str
    after: str
    kind: PrecedenceKind
    source: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Ordering:
    needs: tuple[OperationNeed, ...]
    edges: tuple[Precedence, ...]
    cycle: tuple[str, ...]


def prerequisites(catalog: Catalog) -> dict[str, tuple[Precedence, ...]]:
    found: dict[str, list[Precedence]] = {}
    for rule in catalog.rules:
        for before, after in pairwise(rule.operation_ids):
            found.setdefault(after, []).append(
                Precedence(
                    before=before, after=after, kind=PrecedenceKind.REQUIRES, source=rule.rule_id
                )
            )
    for operation in catalog.operations:
        for before in AFTER_NOTE.findall(operation.note):
            found.setdefault(operation.operation_id, []).append(
                Precedence(
                    before=before.upper(),
                    after=operation.operation_id,
                    kind=PrecedenceKind.REQUIRES,
                    source=f"A05_02 {operation.operation_id}",
                )
            )
    return {k: tuple(_unique(v)) for k, v in found.items()}


def base_producers(catalog: Catalog) -> dict[str, str]:
    producers: dict[str, str] = {}
    for operation in sorted(catalog.operations, key=lambda o: operation_order(o.operation_id)):
        texts = [operation.control, *(t.action for t in catalog.transitions_of(operation))]
        for text in texts:
            for group in BASE_WORDS.findall(text):
                for letter in re.findall(r"[ABCА]", group.upper()):
                    producers.setdefault(letter.replace("А", "A"), operation.operation_id)
    return producers


def precedence(
    needs: tuple[OperationNeed, ...],
    catalog: Catalog,
    elements: tuple[Element, ...],
    ordered_by_engineer: Iterable[tuple[str, str]],
) -> tuple[Precedence, ...]:
    present = {n.operation_id for n in needs}
    machining = [n.operation_id for n in needs if n.operation_id not in FINISHING]
    owners = _owners(needs)
    edges: list[Precedence] = []
    for chain in prerequisites(catalog).values():
        edges.extend(chain)
    bases = base_producers(catalog)
    first = bases.get("A")
    for operation_id in machining:
        if first is not None and operation_id != first:
            edges.append(_order(first, operation_id, "N06 base A first"))
    by_id = {e.element_id: e for e in elements}
    for need in needs:
        for element_id in need.element_ids:
            element = by_id.get(element_id)
            if element is None or element.is_base:
                continue
            for base in _bases_of(element):
                producer = bases.get(base)
                if producer is not None and producer != need.operation_id:
                    edges.append(
                        _order(producer, need.operation_id, f"base {base} of {element_id}")
                    )
        operation = catalog.operation(need.operation_id)
        for transition in catalog.transitions_of(operation) if operation else ():
            for mentioned in ELEMENT_ID.findall(transition.action):
                for producer in owners.get(mentioned, ()):
                    if producer != need.operation_id:
                        edges.append(
                            _order(
                                producer, need.operation_id, f"A05_03 {transition.transition_id}"
                            )
                        )
    for operation_id in machining:
        edges.append(_order(operation_id, DEBURR_OPERATION, "deburr after machining"))
        edges.append(_order(operation_id, CONTROL_OPERATION, "N04 control after machining"))
    edges.append(_order(DEBURR_OPERATION, CONTROL_OPERATION, "N04 control is last"))
    for before, after in ordered_by_engineer:
        edges.append(_order(before, after, "engineer"))
    return tuple(
        e
        for e in _unique(edges)
        if e.before in present and e.after in present and e.before != e.after
    )


def order_needs(needs: tuple[OperationNeed, ...], edges: tuple[Precedence, ...]) -> Ordering:
    by_id = {n.operation_id: n for n in needs}
    incoming: dict[str, set[str]] = {n: set() for n in by_id}
    outgoing: dict[str, set[str]] = {n: set() for n in by_id}
    for edge in edges:
        incoming[edge.after].add(edge.before)
        outgoing[edge.before].add(edge.after)
    ready = [(operation_order(n), n) for n, before in incoming.items() if not before]
    heapq.heapify(ready)
    result: list[str] = []
    while ready:
        _, current = heapq.heappop(ready)
        result.append(current)
        for after in sorted(outgoing[current]):
            incoming[after].discard(current)
            if not incoming[after]:
                heapq.heappush(ready, (operation_order(after), after))
    if len(result) < len(by_id):
        cycle = tuple(sorted((n for n in by_id if n not in result), key=operation_order))
        numeric = sorted(by_id, key=operation_order)
        return Ordering(needs=tuple(by_id[n] for n in numeric), edges=edges, cycle=cycle)
    return Ordering(needs=tuple(by_id[n] for n in result), edges=edges, cycle=())


def violations(sequence: Iterable[str], edges: Iterable[Precedence]) -> tuple[Precedence, ...]:
    position = {op: index for index, op in enumerate(sequence)}
    return tuple(
        e
        for e in edges
        if e.before in position and e.after in position and position[e.before] > position[e.after]
    )


def _owners(needs: tuple[OperationNeed, ...]) -> dict[str, tuple[str, ...]]:
    owners: dict[str, list[str]] = {}
    for need in needs:
        for element_id in need.element_ids:
            owners.setdefault(element_id, []).append(need.operation_id)
    return {k: tuple(v) for k, v in owners.items()}


def _bases_of(element: Element) -> set[str]:
    return {b for r in element.requirements for b in r.reference_bases if b != element.element_id}


def _order(before: str, after: str, source: str) -> Precedence:
    return Precedence(before=before, after=after, kind=PrecedenceKind.ORDER, source=source)


def _unique(edges: Iterable[Precedence]) -> list[Precedence]:
    seen: dict[tuple[str, str], Precedence] = {}
    for edge in edges:
        key = (edge.before, edge.after)
        if key not in seen or edge.kind is PrecedenceKind.REQUIRES:
            seen[key] = edge
    return list(seen.values())
