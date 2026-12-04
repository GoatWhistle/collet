import re
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from app.domain.reference import Catalog, Machine, Operation

SWITCH_PENALTY = 0.1
TRANSPORT_OPERATION = "OP15"
CONTROL_OPERATION = "OP80"
DEBURR_OPERATION = "OP75"


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationNeed:
    operation_id: str
    element_ids: tuple[str, ...]
    rule_ids: tuple[str, ...]
    reason: str
    tolerance_mm: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class Candidate:
    machine_id: str
    eligible: bool
    risk: float | None
    rejected_because: str | None


@dataclass(frozen=True, slots=True, kw_only=True)
class RouteStep:
    number: str
    operation_id: str
    name: str
    kind: str
    machine_id: str
    workplace: str
    element_ids: tuple[str, ...]
    setup_min: float
    piece_min: float
    candidates: tuple[Candidate, ...]
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class BlockedOperation:
    operation_id: str
    name: str
    element_ids: tuple[str, ...]
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Route:
    steps: tuple[RouteStep, ...]
    blocked: tuple[BlockedOperation, ...]


def operation_order(operation_id: str) -> int:
    digits = re.sub(r"\D", "", operation_id)
    return int(digits) if digits else 999


def candidates_for(
    operation: Operation,
    catalog: Catalog,
    blank_mm: tuple[float, float, float],
    risks: Mapping[str, float],
    excluded: Mapping[tuple[str, str], str],
    tolerance_mm: float | None = None,
) -> tuple[Candidate, ...]:
    result: list[Candidate] = []
    for machine_id in operation.machine_ids:
        machine = catalog.machine(machine_id)
        reason = _rejection(
            operation,
            machine,
            blank_mm,
            tolerance_mm,
            excluded.get((operation.operation_id, machine_id)),
        )
        result.append(
            Candidate(
                machine_id=machine_id,
                eligible=reason is None,
                risk=risks.get(machine_id),
                rejected_because=reason,
            )
        )
    for machine in catalog.machines:
        declared = operation.operation_id in machine.operation_ids
        if declared and machine.machine_id not in operation.machine_ids:
            result.append(
                Candidate(
                    machine_id=machine.machine_id,
                    eligible=False,
                    risk=risks.get(machine.machine_id),
                    rejected_because="machine_not_listed_for_operation_in_A05_02",
                )
            )
    return tuple(result)


def _rejection(
    operation: Operation,
    machine: Machine | None,
    blank_mm: tuple[float, float, float],
    tolerance_mm: float | None,
    feedback: str | None,
) -> str | None:
    if machine is None:
        return "machine_missing_in_catalog"
    if not machine.available:
        return "machine_unavailable"
    if operation.operation_id not in machine.operation_ids:
        return "operation_not_in_machine_list"
    capacity = machine.capacity_mm
    if any(c and size > c for size, c in zip(blank_mm, capacity, strict=True)):
        return "blank_exceeds_work_envelope"
    limit = machine.positioning_limit_mm
    if limit and tolerance_mm is not None and limit > tolerance_mm:
        return f"positioning_limit_{limit:g}_coarser_than_tolerance_{tolerance_mm:g}"
    if feedback is not None:
        return f"transition_check_failed: {feedback}"
    return None


def assign_machines(
    options: Sequence[tuple[Operation, tuple[Candidate, ...]]],
) -> list[str]:
    if not options:
        return []
    costs: list[dict[str, tuple[float, list[str]]]] = []
    for index, (_, candidates) in enumerate(options):
        layer: dict[str, tuple[float, list[str]]] = {}
        for candidate in candidates:
            if not candidate.eligible:
                continue
            own = candidate.risk or 0.0
            if index == 0 or not costs[-1]:
                layer[candidate.machine_id] = (own, [candidate.machine_id])
                continue
            best = min(
                (
                    cost + own + (SWITCH_PENALTY if previous != candidate.machine_id else 0.0),
                    path,
                )
                for previous, (cost, path) in costs[-1].items()
            )
            layer[candidate.machine_id] = (best[0], [*best[1], candidate.machine_id])
        costs.append(layer)
    final = min(costs[-1].values(), default=(0.0, []))
    return final[1]


def explain_choice(chosen: str, candidates: tuple[Candidate, ...]) -> str:
    eligible = [c for c in candidates if c.eligible]
    if len(eligible) == 1:
        return f"only_eligible:{chosen}"
    risks = ", ".join(
        f"{c.machine_id}={c.risk:.2f}" if c.risk is not None else f"{c.machine_id}=n/a"
        for c in eligible
    )
    return f"min_risk_and_setups:{chosen} ({risks})"
