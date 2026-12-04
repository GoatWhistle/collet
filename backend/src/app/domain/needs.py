import re
from collections.abc import Collection, Mapping
from dataclasses import dataclass

from app.domain.part import Element
from app.domain.question import Question
from app.domain.reference import Catalog, FeatureRule
from app.domain.route import (
    CONTROL_OPERATION,
    DEBURR_OPERATION,
    OperationNeed,
    operation_order,
)

DIAMETER = "Диаметр"
DIAMETER_MATCH_MM = 0.01
TOOL_DEFINED = ("Диаметр", "Радиус")
KEYWORD_RULE = "keyword"
MANDATORY = (DEBURR_OPERATION, CONTROL_OPERATION)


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
    def by_keyword(self) -> bool:
        return bool(self.chains) and self.chains[0].rule_id == KEYWORD_RULE


def element_plans(
    elements: tuple[Element, ...], catalog: Catalog
) -> tuple[tuple[ElementPlan, ...], tuple[Question, ...]]:
    plans: list[ElementPlan] = []
    questions: list[Question] = []
    for element in elements:
        chains = _chains(element, catalog)
        if not chains:
            questions.append(
                Question(
                    topic="no_operation",
                    operation_id=None,
                    text=f"{element.element_id} ({element.feature_type}): нет правила и "
                    "операции в A05_02. Маршрут для элемента не обоснован.",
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
    always = ElementChain(rule_id="always", operation_ids=MANDATORY, reason="mandatory")
    for operation_id in MANDATORY:
        if catalog.operation(operation_id) is not None and operation_id not in skipped_operations:
            _merge(found, operation_id, "*", always, None)
    return tuple(sorted(found.values(), key=lambda n: operation_order(n.operation_id)))


def _chains(element: Element, catalog: Catalog) -> list[ElementChain]:
    kind = "базовая поверхность" if element.is_base else element.feature_type.lower()
    matching = [r for r in catalog.rules if r.feature_type in kind]
    precise = [r for r in matching if r.precision_only]
    plain = [r for r in matching if not r.precision_only]
    ordered: list[FeatureRule] = (precise or plain) if element.is_precise else [*plain, *precise]
    chains = [
        ElementChain(rule_id=r.rule_id, operation_ids=r.operation_ids, reason=r.rationale)
        for r in ordered
        if r.operation_ids
    ]
    if chains:
        return chains
    keyword = _keyword_match(element, catalog)
    return (
        [
            ElementChain(
                rule_id=KEYWORD_RULE, operation_ids=keyword, reason="keyword_match_in_A05_02"
            )
        ]
        if keyword
        else []
    )


def _keyword_match(element: Element, catalog: Catalog) -> tuple[str, ...]:
    stems = [w[:5] for w in re.findall(r"\w+", element.feature_type.lower()) if len(w) >= 5]
    for operation in catalog.operations:
        text = f"{operation.name} {operation.note}".lower()
        if stems and any(stem in text for stem in stems):
            return (operation.operation_id,)
    return ()


def _hole_tool_gap(
    element: Element, operation_ids: tuple[str, ...], catalog: Catalog
) -> str | None:
    diameter = element.value(DIAMETER)
    if diameter is None or "отверст" not in element.feature_type.lower():
        return None
    available: list[float] = []
    for operation_id in operation_ids:
        operation = catalog.operation(operation_id)
        for transition in catalog.transitions_of(operation) if operation else ():
            tool = catalog.resource(transition.tool_id) if transition.tool_id else None
            if tool is not None and tool.diameter_mm is not None:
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
        if not r.parameter.startswith(TOOL_DEFINED)
        and r.unit != "um"
        and (band := r.tolerance) is not None
        and band > 0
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
