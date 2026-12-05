from collections.abc import Iterable
from dataclasses import dataclass, field

from app.domain.audit import CheckResult, RepairEvent
from app.domain.finding import Finding, Repair, Severity
from app.domain.needs import ElementPlan
from app.domain.reasons import Reason, because
from app.domain.reference import Catalog
from app.domain.verification import CHECKS


@dataclass(slots=True, kw_only=True)
class PlanState:
    nogoods: dict[tuple[str, str], Reason] = field(default_factory=dict)
    chain_choice: dict[str, int] = field(default_factory=dict)
    restored: dict[str, Reason] = field(default_factory=dict)
    dropped_orders: dict[tuple[str, str], Reason] = field(default_factory=dict)
    events: list[RepairEvent] = field(default_factory=list)


def apply_repairs(
    findings: Iterable[Finding],
    state: PlanState,
    plans: tuple[ElementPlan, ...],
    catalog: Catalog,
    iteration: int,
) -> bool:
    chains = {p.element_id: p for p in plans}
    progressed = False
    for finding in findings:
        if finding.severity is not Severity.ERROR:
            continue
        action = _apply(finding, state, chains, catalog)
        if action is None:
            continue
        progressed = True
        state.events.append(
            RepairEvent(
                iteration=iteration,
                check=finding.check,
                problem=finding.detail,
                action=action,
                operation_id=finding.operation_id,
                machine_id=finding.machine_id,
                element_id=finding.element_id,
            )
        )
    return progressed


def _apply(
    finding: Finding,
    state: PlanState,
    chains: dict[str, ElementPlan],
    catalog: Catalog,
) -> Reason | None:
    operation_id, machine_id = finding.operation_id, finding.machine_id
    if finding.repair is Repair.NOGOOD and operation_id and machine_id:
        key = (operation_id, machine_id)
        if key in state.nogoods:
            return None
        state.nogoods[key] = finding.detail
        return because(
            "exclude_machine",
            text=f"exclude_{machine_id}_for_{operation_id}_and_replan",
            machine=machine_id,
            operation=operation_id,
        )
    if finding.repair is Repair.BLOCK and operation_id:
        operation = catalog.operation(operation_id)
        fresh = [
            m
            for m in (operation.machine_ids if operation else ())
            if (operation_id, m) not in state.nogoods
        ]
        for machine in fresh:
            state.nogoods[(operation_id, machine)] = finding.detail
        if not fresh:
            return None
        return because("block_operation", text=f"block_{operation_id}", operation=operation_id)
    if finding.repair is Repair.RESTORE and operation_id:
        target = finding.other_operation_id or operation_id
        if target in state.restored:
            return None
        state.restored[target] = finding.detail
        return because(
            "restore_operation",
            text=f"restore_{target}_despite_engineer_skip",
            operation=target,
        )
    if finding.repair is Repair.NEXT_CHAIN and finding.element_id:
        plan = chains.get(finding.element_id)
        current = state.chain_choice.get(finding.element_id, 0)
        if plan is None or current + 1 >= len(plan.chains):
            return None
        state.chain_choice[finding.element_id] = current + 1
        rule = plan.chains[current + 1].rule_id
        return because(
            "switch_chain",
            text=f"switch_{finding.element_id}_to_rule_{rule}",
            element=finding.element_id,
            rule=rule,
        )
    if finding.repair is Repair.DROP_ORDER:
        before = finding.other_operation_id
        if before is None or operation_id is None or (before, operation_id) in state.dropped_orders:
            return because("drop_engineer_orders") if _drop_all(state, finding) else None
        state.dropped_orders[(before, operation_id)] = finding.detail
        return because(
            "ignore_engineer_order",
            text=f"ignore_engineer_order_{before}_before_{operation_id}",
            before=before,
            operation=operation_id,
        )
    return None


def _drop_all(state: PlanState, finding: Finding) -> bool:
    if ("*", "*") in state.dropped_orders:
        return False
    state.dropped_orders[("*", "*")] = finding.detail
    return True


def check_summary(
    final: Iterable[Finding], events: Iterable[RepairEvent]
) -> tuple[CheckResult, ...]:
    errors: dict[str, list[Reason]] = {}
    warnings: dict[str, list[Reason]] = {}
    for finding in final:
        target = errors if finding.severity is Severity.ERROR else warnings
        target.setdefault(finding.check, []).append(finding.detail)
    repaired: dict[str, list[Reason]] = {}
    for event in events:
        repaired.setdefault(event.check, []).append(event.action)
    results: list[CheckResult] = []
    for check in CHECKS:
        if check in errors:
            results.append(CheckResult(check=check, status="failed", details=tuple(errors[check])))
        elif check in warnings:
            results.append(
                CheckResult(check=check, status="warning", details=tuple(warnings[check]))
            )
        elif check in repaired:
            results.append(
                CheckResult(check=check, status="repaired", details=tuple(repaired[check]))
            )
        else:
            results.append(CheckResult(check=check, status="passed", details=()))
    return tuple(results)
