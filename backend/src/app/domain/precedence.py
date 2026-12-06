import heapq
from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum

from app.domain.policy import OrderKind, OrderRule, ShopPolicy
from app.domain.reference import Catalog
from app.domain.route import OperationNeed

ENGINEER_SOURCE = "engineer"


class PrecedenceKind(StrEnum):
    REQUIRES = "requires"
    ORDER = "order"


@dataclass(frozen=True, slots=True, kw_only=True)
class Precedence:
    before: str
    after: str
    kind: PrecedenceKind
    source: str
    reason: str = ""
    datum: bool = False


@dataclass(frozen=True, slots=True, kw_only=True)
class Ordering:
    needs: tuple[OperationNeed, ...]
    edges: tuple[Precedence, ...]
    cycle: tuple[str, ...]


def prerequisites(catalog: Catalog) -> dict[str, tuple[Precedence, ...]]:
    found: dict[str, list[Precedence]] = {}
    for rule in catalog.policy.order:
        if rule.kind == OrderKind.REQUIRES:
            found.setdefault(rule.after, []).append(_edge(rule))
    return {k: tuple(_unique(v)) for k, v in found.items()}


def precedence(
    needs: tuple[OperationNeed, ...],
    catalog: Catalog,
    part_order: Iterable[OrderRule],
    ordered_by_engineer: Iterable[tuple[str, str]],
) -> tuple[Precedence, ...]:
    present = {n.operation_id for n in needs}
    edges = [_edge(rule) for rule in (*catalog.policy.order, *part_order)]
    for before, after in ordered_by_engineer:
        edges.append(_order(before, after, ENGINEER_SOURCE))
    return tuple(
        e
        for e in _unique(edges)
        if e.before in present and e.after in present and e.before != e.after
    )


def order_needs(
    needs: tuple[OperationNeed, ...], edges: tuple[Precedence, ...], policy: ShopPolicy
) -> Ordering:
    rank = policy.rank
    by_id = {n.operation_id: n for n in needs}
    incoming: dict[str, set[str]] = {n: set() for n in by_id}
    outgoing: dict[str, set[str]] = {n: set() for n in by_id}
    for edge in edges:
        incoming[edge.after].add(edge.before)
        outgoing[edge.before].add(edge.after)
    ready = [(rank(n), n) for n, before in incoming.items() if not before]
    heapq.heapify(ready)
    result: list[str] = []
    while ready:
        _, current = heapq.heappop(ready)
        result.append(current)
        for after in sorted(outgoing[current]):
            incoming[after].discard(current)
            if not incoming[after]:
                heapq.heappush(ready, (rank(after), after))
    if len(result) < len(by_id):
        cycle = tuple(sorted((n for n in by_id if n not in result), key=rank))
        numeric = sorted(by_id, key=rank)
        return Ordering(needs=tuple(by_id[n] for n in numeric), edges=edges, cycle=cycle)
    return Ordering(needs=tuple(by_id[n] for n in result), edges=edges, cycle=())


def violations(sequence: Iterable[str], edges: Iterable[Precedence]) -> tuple[Precedence, ...]:
    position = {op: index for index, op in enumerate(sequence)}
    return tuple(
        e
        for e in edges
        if e.before in position and e.after in position and position[e.before] > position[e.after]
    )


def _edge(rule: OrderRule) -> Precedence:
    kind = PrecedenceKind.REQUIRES if rule.kind == OrderKind.REQUIRES else PrecedenceKind.ORDER
    return Precedence(
        before=rule.before,
        after=rule.after,
        kind=kind,
        source=rule.source,
        reason=rule.reason,
        datum=rule.datum,
    )


def _order(before: str, after: str, source: str) -> Precedence:
    return Precedence(before=before, after=after, kind=PrecedenceKind.ORDER, source=source)


def _unique(edges: Iterable[Precedence]) -> list[Precedence]:
    seen: dict[tuple[str, str], Precedence] = {}
    for edge in edges:
        key = (edge.before, edge.after)
        if key not in seen or edge.kind is PrecedenceKind.REQUIRES:
            seen[key] = edge
    return list(seen.values())
