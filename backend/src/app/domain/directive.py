from collections.abc import Iterable
from dataclasses import dataclass, replace
from enum import StrEnum

from app.domain.reasons import Reason


class DirectiveKind(StrEnum):
    FORBID_MACHINE = "forbid_machine"
    PIN_MACHINE = "pin_machine"
    SKIP_OPERATION = "skip_operation"
    RESTORE_OPERATION = "restore_operation"
    EXCLUDE_ELEMENT = "exclude_element"
    ORDER = "order"
    ACCEPT_RISK = "accept_risk"
    OBJECTIVE = "objective"
    ANSWER = "answer"
    CLEAR = "clear"


class Objective(StrEnum):
    BALANCED = "balanced"
    RISK = "risk"
    SETUPS = "setups"


class DirectiveStatus(StrEnum):
    APPLIED = "applied"
    REJECTED = "rejected"
    UNUSED = "unused"


@dataclass(frozen=True, slots=True, kw_only=True)
class Directive:
    kind: DirectiveKind
    operation_id: str | None = None
    machine_id: str | None = None
    element_id: str | None = None
    other_operation_id: str | None = None
    value: str | None = None
    origin: str = "chat"
    note: str = ""

    @property
    def target(self) -> tuple[str | None, str | None, str | None, str | None]:
        return self.operation_id, self.machine_id, self.element_id, self.other_operation_id


@dataclass(frozen=True, slots=True, kw_only=True)
class DirectiveOutcome:
    directive: Directive
    status: DirectiveStatus
    reason: Reason


def merge_directives(
    current: Iterable[Directive], added: Iterable[Directive]
) -> tuple[Directive, ...]:
    result = list(current)
    for directive in added:
        if directive.kind is DirectiveKind.CLEAR:
            result = [
                d for d in result if d.kind is DirectiveKind.ANSWER or not _cleared(d, directive)
            ]
            continue
        result = [d for d in result if not _superseded(d, directive)]
        result.append(directive)
    return tuple(result)


def _cleared(existing: Directive, clear: Directive) -> bool:
    filters = (
        (clear.operation_id, (existing.operation_id, existing.other_operation_id)),
        (clear.machine_id, (existing.machine_id,)),
        (clear.element_id, (existing.element_id,)),
    )
    return all(wanted is None or wanted in values for wanted, values in filters)


def _superseded(existing: Directive, new: Directive) -> bool:
    kind, other = existing.kind, new.kind
    same_operation = existing.operation_id == new.operation_id
    if kind is DirectiveKind.ANSWER and other is DirectiveKind.ANSWER:
        return existing.value == new.value
    if kind is DirectiveKind.OBJECTIVE and other is DirectiveKind.OBJECTIVE:
        return True
    if kind is DirectiveKind.PIN_MACHINE and other is DirectiveKind.PIN_MACHINE:
        return same_operation
    if kind is DirectiveKind.PIN_MACHINE and other is DirectiveKind.FORBID_MACHINE:
        return existing.machine_id == new.machine_id and new.operation_id in (
            None,
            existing.operation_id,
        )
    if kind is DirectiveKind.FORBID_MACHINE and other is DirectiveKind.PIN_MACHINE:
        return existing.machine_id == new.machine_id and existing.operation_id in (
            None,
            new.operation_id,
        )
    if {kind, other} == {DirectiveKind.SKIP_OPERATION, DirectiveKind.RESTORE_OPERATION}:
        return same_operation
    if kind is DirectiveKind.ORDER and other is DirectiveKind.ORDER:
        pair = {existing.operation_id, existing.other_operation_id}
        return pair == {new.operation_id, new.other_operation_id}
    return existing.kind == new.kind and existing.target == new.target


def with_origin(directives: Iterable[Directive], origin: str) -> tuple[Directive, ...]:
    return tuple(replace(d, origin=origin) for d in directives)


def answered(directives: Iterable[Directive]) -> dict[str, str]:
    return {
        d.value: d.note
        for d in directives
        if d.kind is DirectiveKind.ANSWER and d.value is not None
    }


def objective_of(directives: Iterable[Directive]) -> Objective:
    chosen = [
        d.value
        for d in directives
        if d.kind is DirectiveKind.OBJECTIVE and d.value is not None and d.value in Objective
    ]
    return Objective(chosen[-1]) if chosen else Objective.BALANCED


@dataclass(frozen=True, slots=True, kw_only=True)
class DirectiveSet:
    forbidden: frozenset[tuple[str | None, str]]
    pinned: dict[str, str]
    skipped: frozenset[str]
    excluded: frozenset[str]
    orders: tuple[tuple[str, str], ...]
    accepted_risk: frozenset[tuple[str | None, str]]
    objective: Objective
    answers: dict[str, str]


def directive_set(directives: Iterable[Directive]) -> DirectiveSet:
    items = tuple(directives)

    def of(kind: DirectiveKind) -> list[Directive]:
        return [d for d in items if d.kind is kind]

    return DirectiveSet(
        forbidden=frozenset(
            (d.operation_id, d.machine_id)
            for d in of(DirectiveKind.FORBID_MACHINE)
            if d.machine_id is not None
        ),
        pinned={
            d.operation_id: d.machine_id
            for d in of(DirectiveKind.PIN_MACHINE)
            if d.operation_id is not None and d.machine_id is not None
        },
        skipped=frozenset(
            d.operation_id for d in of(DirectiveKind.SKIP_OPERATION) if d.operation_id is not None
        ),
        excluded=frozenset(
            d.element_id for d in of(DirectiveKind.EXCLUDE_ELEMENT) if d.element_id is not None
        ),
        orders=tuple(
            (d.operation_id, d.other_operation_id)
            for d in of(DirectiveKind.ORDER)
            if d.operation_id is not None and d.other_operation_id is not None
        ),
        accepted_risk=frozenset(
            (d.operation_id, d.machine_id)
            for d in of(DirectiveKind.ACCEPT_RISK)
            if d.machine_id is not None
        ),
        objective=objective_of(items),
        answers=answered(items),
    )
