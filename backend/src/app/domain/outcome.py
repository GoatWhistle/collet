from collections.abc import Collection, Iterable

from app.domain.directive import Directive, DirectiveKind, DirectiveOutcome, DirectiveStatus
from app.domain.reasons import Reason, because
from app.domain.reference import Catalog
from app.domain.repair import PlanState
from app.domain.route import Route

APPLIED = DirectiveStatus.APPLIED
REJECTED = DirectiveStatus.REJECTED
UNUSED = DirectiveStatus.UNUSED


def directive_outcomes(
    directives: Iterable[Directive],
    route: Route,
    state: PlanState,
    catalog: Catalog,
    element_ids: Collection[str],
) -> tuple[DirectiveOutcome, ...]:
    return tuple(
        DirectiveOutcome(directive=d, status=status, reason=reason)
        for d in directives
        if d.kind is not DirectiveKind.ANSWER
        for status, reason in (_outcome(d, route, state, catalog, element_ids),)
    )


def unknown_reference(
    directive: Directive, catalog: Catalog, element_ids: Collection[str]
) -> str | None:
    for operation_id in (directive.operation_id, directive.other_operation_id):
        if operation_id is not None and catalog.operation(operation_id) is None:
            return f"unknown_operation_{operation_id}"
    if directive.machine_id is not None and catalog.machine(directive.machine_id) is None:
        return f"unknown_machine_{directive.machine_id}"
    if directive.element_id is not None and directive.element_id not in element_ids:
        return f"unknown_element_{directive.element_id}"
    return None


def _outcome(
    directive: Directive,
    route: Route,
    state: PlanState,
    catalog: Catalog,
    element_ids: Collection[str],
) -> tuple[DirectiveStatus, Reason]:
    unknown = unknown_reference(directive, catalog, element_ids)
    if unknown is not None:
        return REJECTED, because("unknown_reference", text=unknown, reference=unknown)
    kind = directive.kind
    if kind is DirectiveKind.PIN_MACHINE:
        return _pin(directive, route)
    if kind is DirectiveKind.FORBID_MACHINE:
        used = [
            s.operation_id
            for s in route.steps
            if s.machine_id == directive.machine_id
            and directive.operation_id in (None, s.operation_id)
        ]
        if used:
            return REJECTED, because(
                "still_assigned", text="still_assigned:" + ",".join(used), operations=",".join(used)
            )
        return APPLIED, because("machine_not_used")
    if kind is DirectiveKind.SKIP_OPERATION and directive.operation_id in state.restored:
        return REJECTED, state.restored[directive.operation_id or ""]
    if kind is DirectiveKind.ORDER:
        key = (directive.operation_id or "", directive.other_operation_id or "")
        dropped = state.dropped_orders.get(key) or state.dropped_orders.get(("*", "*"))
        if dropped is not None:
            return REJECTED, dropped
        sequence = [s.operation_id for s in route.steps]
        if key[0] not in sequence or key[1] not in sequence:
            return UNUSED, because("operation_not_in_route")
    return APPLIED, because("applied", text="")


def _pin(directive: Directive, route: Route) -> tuple[DirectiveStatus, Reason]:
    step = next((s for s in route.steps if s.operation_id == directive.operation_id), None)
    if step is not None and step.machine_id == directive.machine_id:
        return APPLIED, because("applied", text="")
    blocked = next((b for b in route.blocked if b.operation_id == directive.operation_id), None)
    if step is None and blocked is None:
        return UNUSED, because("operation_not_in_route")
    candidates = step.candidates if step is not None else ()
    candidate = next((c for c in candidates if c.machine_id == directive.machine_id), None)
    if candidate is not None and candidate.rejected_because:
        return REJECTED, candidate.rejected_because
    if candidate is None and step is not None:
        return REJECTED, because("machine_not_listed_for_operation_in_A05_02")
    return REJECTED, blocked.reason if blocked else because("not_assigned")
