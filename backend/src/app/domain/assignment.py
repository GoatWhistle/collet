from collections.abc import Collection, Mapping, Sequence
from dataclasses import dataclass, field, replace

from app.domain.directive import Objective
from app.domain.reasons import Reason, because
from app.domain.reference import Catalog, Machine, Operation
from app.domain.route import Candidate

SWITCH_PENALTY = {Objective.BALANCED: 0.1, Objective.RISK: 0.01, Objective.SETUPS: 1.0}
LOAD_WEIGHT = 0.5
FULL_LOAD_PCT = 100.0
FORBIDDEN = "forbidden_by_engineer"


@dataclass(frozen=True, slots=True, kw_only=True)
class Constraints:
    nogoods: Mapping[tuple[str, str], Reason] = field(default_factory=dict)
    forbidden: Collection[tuple[str | None, str]] = ()
    pinned: Mapping[str, str] = field(default_factory=dict)
    objective: Objective = Objective.BALANCED

    def is_forbidden(self, operation_id: str, machine_id: str) -> bool:
        return (operation_id, machine_id) in self.forbidden or (None, machine_id) in self.forbidden


def candidates_for(
    operation: Operation,
    catalog: Catalog,
    blank_mm: tuple[float, float, float],
    risks: Mapping[str, float],
    constraints: Constraints,
    tolerance_mm: float | None = None,
) -> tuple[Candidate, ...]:
    operation_id = operation.operation_id
    hard = {
        machine_id: _rejection(
            operation,
            catalog.machine(machine_id),
            blank_mm,
            tolerance_mm,
            constraints.nogoods.get((operation_id, machine_id)),
        )
        for machine_id in operation.machine_ids
    }
    pinned = constraints.pinned.get(operation_id)
    pin_holds = pinned is not None and pinned in hard and hard[pinned] is None
    result: list[Candidate] = []
    for machine_id, reason in hard.items():
        if reason is None and constraints.is_forbidden(operation_id, machine_id):
            reason = because(FORBIDDEN)
        if reason is None and pin_holds and machine_id != pinned:
            reason = because(
                "pinned_by_engineer_to", text=f"pinned_by_engineer_to_{pinned}", machine=pinned
            )
        result.append(
            Candidate(
                machine_id=machine_id,
                eligible=reason is None,
                risk=risks.get(machine_id),
                rejected_because=reason,
                load_pct=_load_of(catalog, machine_id),
            )
        )
    for machine in catalog.machines:
        declared = operation_id in machine.operation_ids
        if declared and machine.machine_id not in operation.machine_ids:
            result.append(
                Candidate(
                    machine_id=machine.machine_id,
                    eligible=False,
                    risk=risks.get(machine.machine_id),
                    rejected_because=because("machine_not_listed_for_operation_in_A05_02"),
                    load_pct=machine.load_pct,
                )
            )
    return tuple(result)


def machine_cost(candidate: Candidate) -> float:
    return (candidate.risk or 0.0) + LOAD_WEIGHT * candidate.load_pct / 100.0


def _load_of(catalog: Catalog, machine_id: str) -> float:
    machine = catalog.machine(machine_id)
    return machine.load_pct if machine is not None else 0.0


def hard_rejection(
    operation: Operation,
    machine: Machine | None,
    blank_mm: tuple[float, float, float],
    tolerance_mm: float | None,
) -> Reason | None:
    return _rejection(operation, machine, blank_mm, tolerance_mm, None)


def _rejection(
    operation: Operation,
    machine: Machine | None,
    blank_mm: tuple[float, float, float],
    tolerance_mm: float | None,
    feedback: Reason | None,
) -> Reason | None:
    if machine is None:
        return because("machine_missing_in_catalog")
    if not machine.available:
        return because("machine_unavailable")
    if machine.load_pct >= FULL_LOAD_PCT:
        return because("machine_fully_loaded")
    if operation.operation_id not in machine.operation_ids:
        return because("operation_not_in_machine_list")
    capacity = machine.capacity_mm
    if any(c and size > c for size, c in zip(blank_mm, capacity, strict=True)):
        return because("blank_exceeds_work_envelope")
    limit = machine.positioning_limit_mm
    if limit and tolerance_mm is not None and limit > tolerance_mm:
        return because(
            "positioning_coarser_than_tolerance",
            text=f"positioning_limit_{limit:g}_coarser_than_tolerance_{tolerance_mm:g}",
            limit=limit,
            tolerance=tolerance_mm,
        )
    if feedback is not None:
        return because(
            "transition_check_failed", feedback, text=f"transition_check_failed: {feedback}"
        )
    return None


def assign_machines(
    options: Sequence[tuple[Candidate, ...]], objective: Objective
) -> tuple[list[str], list[tuple[Candidate, ...]]]:
    if not options:
        return [], []
    penalty = SWITCH_PENALTY[objective]
    best_cost, best_path = _solve(options, penalty, None)
    priced: list[tuple[Candidate, ...]] = []
    for index, candidates in enumerate(options):
        updated: list[Candidate] = []
        for candidate in candidates:
            if not candidate.eligible:
                updated.append(candidate)
                continue
            if candidate.machine_id == best_path[index]:
                updated.append(replace(candidate, cost_delta=0.0))
                continue
            cost, _ = _solve(options, penalty, (index, candidate.machine_id))
            updated.append(replace(candidate, cost_delta=round(cost - best_cost, 4)))
        priced.append(tuple(updated))
    return best_path, priced


def _solve(
    options: Sequence[tuple[Candidate, ...]], penalty: float, forced: tuple[int, str] | None
) -> tuple[float, list[str]]:
    layers: list[dict[str, tuple[float, list[str]]]] = []
    for index, candidates in enumerate(options):
        layer: dict[str, tuple[float, list[str]]] = {}
        for candidate in candidates:
            if not candidate.eligible:
                continue
            if forced is not None and forced[0] == index and candidate.machine_id != forced[1]:
                continue
            own = machine_cost(candidate)
            if not layers or not layers[-1]:
                layer[candidate.machine_id] = (own, [candidate.machine_id])
                continue
            cost, path = min(
                (cost + own + (penalty if previous != candidate.machine_id else 0.0), path)
                for previous, (cost, path) in layers[-1].items()
            )
            layer[candidate.machine_id] = (cost, [*path, candidate.machine_id])
        layers.append(layer)
    return min(layers[-1].values(), default=(0.0, []))


def explain_choice(chosen: str, candidates: tuple[Candidate, ...]) -> Reason:
    eligible = [c for c in candidates if c.eligible]
    if len(eligible) == 1:
        return because("only_eligible", text=f"only_eligible:{chosen}", machine=chosen)
    risks = ", ".join(
        (f"{c.machine_id}={c.risk:.2f}" if c.risk is not None else f"{c.machine_id}=n/a")
        + f"/{c.load_pct:.0f}"
        for c in eligible
    )
    return because(
        "min_risk_load_and_setups",
        *(
            because(
                "machine_risk",
                machine=c.machine_id,
                percent=round(c.risk * 100),
                load=round(c.load_pct),
            )
            if c.risk is not None
            else because("machine_no_risk", machine=c.machine_id, load=round(c.load_pct))
            for c in eligible
        ),
        text=f"min_risk_load_and_setups:{chosen} ({risks})",
        machine=chosen,
    )
