import re
from collections.abc import Mapping

from app.domain.forecast import HIGH_FROM
from app.domain.part import Element, PartTask
from app.domain.reference import Catalog, FeatureRule, Operation
from app.domain.report import Question
from app.domain.route import (
    CONTROL_OPERATION,
    DEBURR_OPERATION,
    TRANSPORT_OPERATION,
    BlockedOperation,
    Candidate,
    OperationNeed,
    Route,
    RouteStep,
    assign_machines,
    candidates_for,
    explain_choice,
    operation_order,
)


class RouteAgent:
    name = "route"

    def needs(
        self, elements: tuple[Element, ...], catalog: Catalog
    ) -> tuple[tuple[OperationNeed, ...], tuple[Question, ...]]:
        found: dict[str, OperationNeed] = {}
        questions: list[Question] = []
        for element in elements:
            rule = _rule_for(element, catalog.rules)
            operation_ids = rule.operation_ids if rule else _keyword_match(element, catalog)
            if not operation_ids:
                questions.append(
                    Question(
                        topic="no_operation",
                        operation_id=None,
                        text=f"{element.element_id} ({element.feature_type}): нет правила и "
                        "операции в A05_02. Маршрут для элемента не обоснован.",
                    )
                )
                continue
            reason = rule.rationale if rule else "keyword_match_in_A05_02"
            rule_id = rule.rule_id if rule else "keyword"
            for operation_id in operation_ids:
                _merge(found, operation_id, element.element_id, rule_id, reason)
        for operation_id in (DEBURR_OPERATION, CONTROL_OPERATION):
            if catalog.operation(operation_id) is not None:
                _merge(found, operation_id, "*", "always", "mandatory_finishing_or_control")
        ordered = sorted(found.values(), key=lambda n: operation_order(n.operation_id))
        return tuple(ordered), tuple(questions)

    def plan(
        self,
        needs: tuple[OperationNeed, ...],
        catalog: Catalog,
        task: PartTask,
        risks: Mapping[str, float],
        excluded: Mapping[tuple[str, str], str],
    ) -> tuple[Route, tuple[Question, ...]]:
        options: list[tuple[Operation, tuple[Candidate, ...], OperationNeed]] = []
        blocked: list[BlockedOperation] = []
        for need in needs:
            operation = catalog.operation(need.operation_id)
            if operation is None:
                continue
            candidates = candidates_for(operation, catalog, task.blank_mm, risks, excluded)
            if not any(c.eligible for c in candidates):
                reasons = "; ".join(f"{c.machine_id}: {c.rejected_because}" for c in candidates)
                blocked.append(
                    BlockedOperation(
                        operation_id=operation.operation_id,
                        name=operation.name,
                        element_ids=need.element_ids,
                        reason=reasons or "no_machines_listed",
                    )
                )
                continue
            options.append((operation, candidates, need))
        chosen = assign_machines([(o, c) for o, c, _ in options])
        steps = _with_transport(options, chosen, catalog)
        return Route(steps=steps, blocked=tuple(blocked)), _questions(steps, blocked)


def _rule_for(element: Element, rules: tuple[FeatureRule, ...]) -> FeatureRule | None:
    kind = element.feature_type.lower()
    if element.is_base:
        kind = "базовая поверхность"
    matching = [r for r in rules if r.feature_type in kind]
    precise = [r for r in matching if r.precision_only]
    if element.is_precise and precise:
        return precise[0]
    plain = [r for r in matching if not r.precision_only]
    return plain[0] if plain else None


def _keyword_match(element: Element, catalog: Catalog) -> tuple[str, ...]:
    stems = [w[:5] for w in re.findall(r"\w+", element.feature_type.lower()) if len(w) >= 5]
    for operation in catalog.operations:
        text = f"{operation.name} {operation.note}".lower()
        if stems and any(stem in text for stem in stems):
            return (operation.operation_id,)
    return ()


def _merge(
    found: dict[str, OperationNeed], operation_id: str, element: str, rule: str, why: str
) -> None:
    current = found.get(operation_id)
    if current is None:
        found[operation_id] = OperationNeed(
            operation_id=operation_id, element_ids=(element,), rule_ids=(rule,), reason=why
        )
        return
    found[operation_id] = OperationNeed(
        operation_id=operation_id,
        element_ids=tuple(dict.fromkeys((*current.element_ids, element))),
        rule_ids=tuple(dict.fromkeys((*current.rule_ids, rule))),
        reason=current.reason,
    )


def _with_transport(
    options: list[tuple[Operation, tuple[Candidate, ...], OperationNeed]],
    chosen: list[str],
    catalog: Catalog,
) -> tuple[RouteStep, ...]:
    transport = catalog.operation(TRANSPORT_OPERATION)
    mover = next(
        (
            m.machine_id
            for m in catalog.machines
            if transport and m.available and TRANSPORT_OPERATION in m.operation_ids
        ),
        None,
    )
    steps: list[RouteStep] = []
    previous: str | None = None
    for (operation, candidates, need), machine_id in zip(options, chosen, strict=True):
        if previous is not None and previous != machine_id and transport and mover:
            steps.append(_step(len(steps), transport, mover, (), (), "workplace_change", catalog))
        steps.append(
            _step(
                len(steps),
                operation,
                machine_id,
                need.element_ids,
                candidates,
                explain_choice(machine_id, candidates),
                catalog,
            )
        )
        previous = machine_id
    return tuple(steps)


def _step(
    index: int,
    operation: Operation,
    machine_id: str,
    elements: tuple[str, ...],
    candidates: tuple[Candidate, ...],
    reason: str,
    catalog: Catalog,
) -> RouteStep:
    machine = catalog.machine(machine_id)
    kind = (
        "transport"
        if operation.operation_id == TRANSPORT_OPERATION
        else "control"
        if operation.operation_id == CONTROL_OPERATION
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


def _questions(
    steps: tuple[RouteStep, ...], blocked: list[BlockedOperation]
) -> tuple[Question, ...]:
    result = [
        Question(
            topic="blocked_operation",
            operation_id=b.operation_id,
            text=f"{b.operation_id} «{b.name}» нельзя назначить: {b.reason}. "
            "Нужна замена оборудования или решение технолога.",
        )
        for b in blocked
    ]
    for step in steps:
        chosen = next((c for c in step.candidates if c.machine_id == step.machine_id), None)
        if chosen and chosen.risk is not None and chosen.risk >= HIGH_FROM:
            result.append(
                Question(
                    topic="high_risk_no_alternative",
                    operation_id=step.operation_id,
                    text=f"{step.number} {step.operation_id}: назначен {step.machine_id} с "
                    f"высоким риском отказа {chosen.risk:.2f}, менее рискованной замены нет.",
                )
            )
    return tuple(result)
