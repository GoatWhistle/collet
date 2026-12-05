from collections.abc import Iterable
from itertools import pairwise

from app.domain.assignment import hard_rejection
from app.domain.element_match import ElementMatch, Side
from app.domain.finding import Draft, Finding, Repair, Severity
from app.domain.part import PartTask
from app.domain.precedence import PrecedenceKind, prerequisites, violations
from app.domain.reasons import Reason, because
from app.domain.reference import Catalog

CHECKS = (
    "assignment",
    "transitions",
    "magazine",
    "modes",
    "precedence",
    "prerequisites",
    "access",
    "control",
    "transport",
    "coverage",
)


def verify(
    draft: Draft, catalog: Catalog, task: PartTask, matches: tuple[ElementMatch, ...]
) -> tuple[Finding, ...]:
    return (
        *_assignment(draft, catalog, task),
        *_transitions(draft),
        *_magazine(draft, catalog),
        *_modes(draft, catalog),
        *_precedence(draft),
        *_prerequisites(draft, catalog),
        *_access(draft, catalog, matches),
        *_control(draft, catalog.roles.control),
        *_transport(draft),
        *_coverage(draft),
    )


def _assignment(draft: Draft, catalog: Catalog, task: PartTask) -> Iterable[Finding]:
    needs = {n.operation_id: n for n in draft.ordering.needs}
    for step in draft.route.steps:
        operation = catalog.operation(step.operation_id)
        need = needs.get(step.operation_id)
        if operation is None:
            continue
        tolerance = need.tolerance_mm if need else None
        reason = hard_rejection(
            operation, catalog.machine(step.machine_id), task.blank_mm, tolerance
        )
        if reason is not None:
            yield _nogood("assignment", step.operation_id, step.machine_id, reason)


def _transitions(draft: Draft) -> Iterable[Finding]:
    for item in draft.rejected:
        detail = because(
            "transition_rejected",
            item.reason,
            text=f"{item.transition_id}: {item.reason}",
            transition=item.transition_id,
        )
        yield _nogood("transitions", item.step.operation_id, item.step.machine_id, detail)


def _magazine(draft: Draft, catalog: Catalog) -> Iterable[Finding]:
    loaded: dict[str, set[str]] = {}
    for card in draft.cards:
        machine = catalog.machine(card.machine_id)
        tools = {t.tool.resource_id for t in card.transitions if t.tool and t.mode}
        if machine is None or not machine.tool_slots or not tools:
            continue
        current = loaded.setdefault(card.machine_id, set())
        if len(current | tools) > machine.tool_slots:
            yield _nogood(
                "magazine",
                card.operation_id,
                card.machine_id,
                because(
                    "magazine_overflow",
                    text=f"tools_{len(current | tools)}_exceed_magazine_{machine.tool_slots}",
                    tools=len(current | tools),
                    slots=machine.tool_slots,
                ),
            )
            continue
        current.update(tools)


def _modes(draft: Draft, catalog: Catalog) -> Iterable[Finding]:
    for card in draft.cards:
        machine = catalog.machine(card.machine_id)
        for plan in card.transitions:
            mode = plan.mode
            if mode is None or machine is None:
                continue
            rpm_cap = machine.max_spindle_rpm or mode.rpm_range[1]
            feed_cap = machine.max_feed_mm_min or mode.feed_range[1]
            inside = mode.rpm_range[0] <= mode.rpm <= min(
                mode.rpm_range[1], rpm_cap
            ) and mode.feed_range[0] <= mode.feed <= min(mode.feed_range[1], feed_cap)
            if not inside:
                detail = because(
                    "mode_outside_limits",
                    text=f"{plan.transition_id}: mode_{mode.mode_id}_outside_limits",
                    transition=plan.transition_id,
                    mode=mode.mode_id,
                )
                yield _nogood("modes", card.operation_id, card.machine_id, detail)


def _precedence(draft: Draft) -> Iterable[Finding]:
    sequence = [s.operation_id for s in draft.route.steps]
    for edge in violations(sequence, draft.ordering.edges):
        repair = Repair.DROP_ORDER if edge.source == "engineer" else Repair.NONE
        yield Finding(
            check="precedence",
            severity=Severity.ERROR,
            repair=repair,
            detail=because(
                "must_precede",
                text=f"{edge.before}_must_precede_{edge.after} ({edge.source})",
                before=edge.before,
                after=edge.after,
                source=edge.source,
            ),
            operation_id=edge.after,
            other_operation_id=edge.before,
        )
    if draft.ordering.cycle:
        yield Finding(
            check="precedence",
            severity=Severity.ERROR,
            repair=Repair.DROP_ORDER,
            detail=because(
                "order_cycle",
                text="order_cycle:" + ",".join(draft.ordering.cycle),
                operations=",".join(draft.ordering.cycle),
            ),
        )


def _prerequisites(draft: Draft, catalog: Catalog) -> Iterable[Finding]:
    placed = {s.operation_id for s in draft.route.steps}
    needed = {n.operation_id for n in draft.ordering.needs}
    for step in draft.route.steps:
        for edge in prerequisites(catalog).get(step.operation_id, ()):
            if edge.kind is not PrecedenceKind.REQUIRES or edge.before in placed:
                continue
            skipped = edge.before in draft.skipped
            if not skipped and edge.before not in needed:
                continue
            yield Finding(
                check="prerequisites",
                severity=Severity.ERROR,
                repair=Repair.RESTORE if skipped else Repair.BLOCK,
                detail=because(
                    "requires",
                    text=f"{step.operation_id}_requires_{edge.before} ({edge.source})",
                    operation=step.operation_id,
                    before=edge.before,
                    source=edge.source,
                ),
                operation_id=step.operation_id,
                other_operation_id=edge.before,
            )
    for edge in draft.ordering.edges:
        on_base = edge.datum
        if on_base and edge.before in needed - placed and edge.after in placed:
            yield Finding(
                check="prerequisites",
                severity=Severity.WARNING,
                repair=Repair.NONE,
                detail=because(
                    "needs_base_from_blocked",
                    text=f"{edge.after}_needs_base_from_blocked_{edge.before} ({edge.source})",
                    operation=edge.after,
                    before=edge.before,
                    source=edge.source,
                ),
                operation_id=edge.after,
                other_operation_id=edge.before,
            )


def _access(draft: Draft, catalog: Catalog, matches: tuple[ElementMatch, ...]) -> Iterable[Finding]:
    bottom = {m.element_id for m in matches if m.side is Side.BOTTOM}
    chains = {p.element_id: len(p.chains) for p in draft.plans}
    for step in draft.route.steps:
        operation = catalog.operation(step.operation_id)
        if operation is None or step.kind != "machining":
            continue
        resetup = any(
            catalog.policy.traits(t.transition_id).resetup
            for t in catalog.transitions_of(operation)
        )
        for element_id in step.element_ids:
            if element_id not in bottom or resetup:
                continue
            more = draft.chain_choice.get(element_id, 0) + 1 < chains.get(element_id, 0)
            yield Finding(
                check="access",
                severity=Severity.ERROR,
                repair=Repair.NEXT_CHAIN if more else Repair.NONE,
                detail=because(
                    "bottom_side_without_resetup",
                    text=f"{element_id}_bottom_side_without_resetup_in_{step.operation_id}",
                    element=element_id,
                    operation=step.operation_id,
                ),
                operation_id=step.operation_id,
                element_id=element_id,
            )


def _control(draft: Draft, control: str | None) -> Iterable[Finding]:
    steps = draft.route.steps
    if control is None:
        return
    if control in draft.skipped:
        yield Finding(
            check="control",
            severity=Severity.ERROR,
            repair=Repair.RESTORE,
            detail=because("final_control_is_mandatory", text="N04_final_control_is_mandatory"),
            operation_id=control,
        )
    elif steps and any(s.operation_id == control for s in steps[:-1]):
        yield Finding(
            check="control",
            severity=Severity.ERROR,
            repair=Repair.NONE,
            detail=because("control_is_not_last"),
            operation_id=control,
        )


def _transport(draft: Draft) -> Iterable[Finding]:
    for before, after in pairwise(draft.route.steps):
        if before.machine_id != after.machine_id and "transport" not in (before.kind, after.kind):
            yield Finding(
                check="transport",
                severity=Severity.WARNING,
                repair=Repair.NONE,
                detail=because(
                    "no_transport",
                    text=f"no_transport_{before.machine_id}_to_{after.machine_id}",
                    source=before.machine_id,
                    target=after.machine_id,
                ),
                operation_id=after.operation_id,
            )


def _coverage(draft: Draft) -> Iterable[Finding]:
    covered = {e for s in draft.route.steps for e in s.element_ids}
    covered |= {e for b in draft.route.blocked for e in b.element_ids}
    for plan in draft.plans:
        if plan.element_id in draft.excluded or plan.element_id in covered:
            continue
        yield Finding(
            check="coverage",
            severity=Severity.WARNING,
            repair=Repair.NONE,
            detail=because(
                "element_not_in_route",
                text=f"{plan.element_id}_not_in_route",
                element=plan.element_id,
            ),
            element_id=plan.element_id,
        )


def _nogood(check: str, operation_id: str, machine_id: str, detail: Reason) -> Finding:
    return Finding(
        check=check,
        severity=Severity.ERROR,
        repair=Repair.NOGOOD,
        detail=detail,
        operation_id=operation_id,
        machine_id=machine_id,
    )
