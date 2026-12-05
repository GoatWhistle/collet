from collections.abc import Collection, Mapping
from dataclasses import dataclass

from app.domain.part import Element, Measure, Strategy
from app.domain.policy import ToolKind
from app.domain.question import Question
from app.domain.reference import Catalog
from app.domain.route import (
    OperationNeed,
)

DIAMETER_MATCH_MM = 0.01
TOOL_DEFINED = (Measure.DIAMETER, Measure.CORNER_RADIUS, Measure.ROUGHNESS)
AGENT_RULE = "llm"
SIZED_TOOLS = (ToolKind.DRILL, ToolKind.REAMER)


@dataclass(frozen=True, slots=True, kw_only=True)
class ElementChain:
    rule_id: str
    operation_ids: tuple[str, ...]
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ElementPlan:
    element_id: str
    feature_type: str
    chains: tuple[ElementChain, ...]
    tolerance_mm: float | None

    @property
    def without_shop_rule(self) -> bool:
        return bool(self.chains) and self.chains[0].rule_id == AGENT_RULE


def element_plans(
    elements: tuple[Element, ...],
    catalog: Catalog,
    proposed: Mapping[str, tuple[ElementChain, ...]],
) -> tuple[tuple[ElementPlan, ...], tuple[Question, ...]]:
    plans: list[ElementPlan] = []
    questions: list[Question] = []
    for element in elements:
        chains = list(proposed.get(element.element_id, ()))
        if not chains:
            questions.append(
                Question(
                    topic="no_operation",
                    operation_id=None,
                    text=f"{element.element_id} ({element.feature_type}): технолог-агент не "
                    "нашёл операции A05_02 для элемента. Маршрут для элемента не обоснован.",
                )
            )
            continue
        viable = [c for c in chains if _hole_tool_gap(element, c.operation_ids, catalog) is None]
        if not viable:
            gap = _hole_tool_gap(element, chains[0].operation_ids, catalog) or ""
            questions.append(
                Question(
                    topic="no_tool_for_element",
                    operation_id=chains[0].operation_ids[-1],
                    text=gap,
                )
            )
            continue
        plans.append(
            ElementPlan(
                element_id=element.element_id,
                feature_type=element.feature_type,
                chains=tuple(viable),
                tolerance_mm=_tolerance(element),
            )
        )
    return tuple(plans), tuple(questions)


def build_needs(
    plans: tuple[ElementPlan, ...],
    choice: Mapping[str, int],
    excluded_elements: Collection[str],
    skipped_operations: Collection[str],
    catalog: Catalog,
) -> tuple[OperationNeed, ...]:
    found: dict[str, OperationNeed] = {}
    for plan in plans:
        if plan.element_id in excluded_elements:
            continue
        chain = plan.chains[min(choice.get(plan.element_id, 0), len(plan.chains) - 1)]
        for operation_id in chain.operation_ids:
            if operation_id in skipped_operations:
                continue
            _merge(found, operation_id, plan.element_id, chain, plan.tolerance_mm)
    mandatory = catalog.roles.mandatory
    always = ElementChain(rule_id="always", operation_ids=mandatory, reason="mandatory")
    for operation_id in mandatory:
        if catalog.operation(operation_id) is not None and operation_id not in skipped_operations:
            _merge(found, operation_id, "*", always, None)
    return tuple(sorted(found.values(), key=lambda n: catalog.policy.rank(n.operation_id)))


def _hole_tool_gap(
    element: Element, operation_ids: tuple[str, ...], catalog: Catalog
) -> str | None:
    diameter = element.value(Measure.DIAMETER)
    if diameter is None or element.strategy != Strategy.HOLE:
        return None
    available: list[float] = []
    for operation_id in operation_ids:
        operation = catalog.operation(operation_id)
        for transition in catalog.transitions_of(operation) if operation else ():
            tool = catalog.resource(transition.tool_id) if transition.tool_id else None
            sized = tool is not None and catalog.policy.tool_kind(tool.resource_id) in SIZED_TOOLS
            if tool is not None and sized and tool.diameter_mm is not None:
                available.append(tool.diameter_mm)
    if not available or any(abs(d - diameter) <= DIAMETER_MATCH_MM for d in available):
        return None
    sizes = ", ".join(f"Ø{d:g}" for d in sorted(set(available)))
    return (
        f"{element.element_id} ({element.feature_type}) Ø{diameter:g}: в переходах "
        f"{'|'.join(operation_ids)} есть только инструмент {sizes}. Нужен инструмент под этот "
        "диаметр или решение технолога."
    )


def _tolerance(element: Element) -> float | None:
    bands = [
        band / 2
        for r in element.requirements
        if r.measure not in TOOL_DEFINED and (band := r.tolerance) is not None and band > 0
    ]
    return min(bands) if bands else None


def _merge(
    found: dict[str, OperationNeed],
    operation_id: str,
    element: str,
    chain: ElementChain,
    tolerance: float | None,
) -> None:
    current = found.get(operation_id)
    if current is None:
        found[operation_id] = OperationNeed(
            operation_id=operation_id,
            element_ids=(element,),
            rule_ids=(chain.rule_id,),
            reason=chain.reason,
            tolerance_mm=tolerance,
        )
        return
    known = [t for t in (current.tolerance_mm, tolerance) if t is not None]
    found[operation_id] = OperationNeed(
        operation_id=operation_id,
        element_ids=tuple(dict.fromkeys((*current.element_ids, element))),
        rule_ids=tuple(dict.fromkeys((*current.rule_ids, chain.rule_id))),
        reason=current.reason,
        tolerance_mm=min(known) if known else None,
    )
