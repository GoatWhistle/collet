from collections.abc import Mapping

from app.domain.assignment import Constraints, assign_machines, candidates_for, explain_choice
from app.domain.part import PartTask
from app.domain.reasons import Reason, because
from app.domain.reference import Catalog, Operation
from app.domain.route import (
    BlockedOperation,
    Candidate,
    OperationNeed,
    Route,
    RouteStep,
)


def build_route(
    needs: tuple[OperationNeed, ...],
    catalog: Catalog,
    task: PartTask,
    risks: Mapping[str, float],
    constraints: Constraints,
) -> Route:
    options: list[tuple[Operation, tuple[Candidate, ...], OperationNeed]] = []
    blocked: list[BlockedOperation] = []
    for need in needs:
        operation = catalog.operation(need.operation_id)
        if operation is None:
            continue
        candidates = candidates_for(
            operation, catalog, task.blank_mm, risks, constraints, need.tolerance_mm
        )
        if not any(c.eligible for c in candidates):
            rejected = tuple(
                because("machine_rejected", c.rejected_because, machine=c.machine_id)
                for c in candidates
                if c.rejected_because is not None
            )
            text = "; ".join(f"{c.machine_id}: {c.rejected_because}" for c in candidates)
            blocked.append(
                BlockedOperation(
                    operation_id=operation.operation_id,
                    name=operation.name,
                    element_ids=need.element_ids,
                    reason=because("no_eligible_machine", *rejected, text=text)
                    if rejected
                    else because("no_machines_listed"),
                )
            )
            continue
        options.append((operation, candidates, need))
    chosen, priced = assign_machines([c for _, c, _ in options], constraints.objective)
    placed = [(o, p, n) for (o, _, n), p in zip(options, priced, strict=True)]
    return Route(steps=_with_transport(placed, chosen, catalog), blocked=tuple(blocked))


def mover(catalog: Catalog) -> str | None:
    transport = catalog.roles.transport
    if transport is None or catalog.operation(transport) is None:
        return None
    return next(
        (m.machine_id for m in catalog.machines if m.available and transport in m.operation_ids),
        None,
    )


def _with_transport(
    placed: list[tuple[Operation, tuple[Candidate, ...], OperationNeed]],
    chosen: list[str],
    catalog: Catalog,
) -> tuple[RouteStep, ...]:
    transport = catalog.operation(catalog.roles.transport or "")
    carrier = mover(catalog)
    steps: list[RouteStep] = []
    previous: str | None = None
    for (operation, candidates, need), machine_id in zip(placed, chosen, strict=True):
        if previous is not None and previous != machine_id and transport and carrier:
            steps.append(
                _step(len(steps), transport, carrier, (), (), because("workplace_change"), catalog)
            )
        steps.append(
            _step(
                len(steps),
                operation,
                machine_id,
                need.element_ids,
                candidates,
                _reason(machine_id, candidates),
                catalog,
            )
        )
        previous = machine_id
    return tuple(steps)


def _reason(machine_id: str, candidates: tuple[Candidate, ...]) -> Reason:
    pinned = any(
        c.rejected_because is not None and c.rejected_because.code == "pinned_by_engineer_to"
        for c in candidates
    )
    if pinned:
        return because(
            "pinned_by_engineer", text=f"pinned_by_engineer:{machine_id}", machine=machine_id
        )
    return explain_choice(machine_id, candidates)


def _step(
    index: int,
    operation: Operation,
    machine_id: str,
    elements: tuple[str, ...],
    candidates: tuple[Candidate, ...],
    reason: Reason,
    catalog: Catalog,
) -> RouteStep:
    machine = catalog.machine(machine_id)
    kind = (
        "transport"
        if operation.operation_id == catalog.roles.transport
        else "control"
        if operation.operation_id == catalog.roles.control
        else "machining"
    )
    return RouteStep(
        number=f"{(index + 1) * 10:03d}",
        operation_id=operation.operation_id,
        name=operation.name,
        kind=kind,
        machine_id=machine_id,
        workplace=machine.equipment_type if machine else machine_id,
        element_ids=elements,
        setup_min=operation.setup_min,
        piece_min=operation.piece_min,
        candidates=candidates,
        reason=reason,
    )
