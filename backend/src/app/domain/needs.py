import re

from app.domain.part import Element
from app.domain.reference import Catalog, FeatureRule
from app.domain.report import Question
from app.domain.route import (
    CONTROL_OPERATION,
    DEBURR_OPERATION,
    OperationNeed,
    operation_order,
)

DIAMETER = "Диаметр"
DIAMETER_MATCH_MM = 0.01
TOOL_DEFINED = ("Диаметр", "Радиус")


def operation_needs(
    elements: tuple[Element, ...], catalog: Catalog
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
        gap = _hole_tool_gap(element, operation_ids, catalog)
        if gap is not None:
            questions.append(
                Question(topic="no_tool_for_element", operation_id=operation_ids[-1], text=gap)
            )
            continue
        reason = rule.rationale if rule else "keyword_match_in_A05_02"
        rule_id = rule.rule_id if rule else "keyword"
        for operation_id in operation_ids:
            _merge(found, operation_id, element.element_id, rule_id, reason, _tolerance(element))
    for operation_id in (DEBURR_OPERATION, CONTROL_OPERATION):
        if catalog.operation(operation_id) is not None:
            _merge(found, operation_id, "*", "always", "mandatory_finishing_or_control", None)
    ordered = sorted(found.values(), key=lambda n: operation_order(n.operation_id))
    return tuple(ordered), tuple(questions)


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
    rule: str,
    why: str,
    tolerance: float | None,
) -> None:
    current = found.get(operation_id)
    if current is None:
        found[operation_id] = OperationNeed(
            operation_id=operation_id,
            element_ids=(element,),
            rule_ids=(rule,),
            reason=why,
            tolerance_mm=tolerance,
        )
        return
    known = [t for t in (current.tolerance_mm, tolerance) if t is not None]
    found[operation_id] = OperationNeed(
        operation_id=operation_id,
        element_ids=tuple(dict.fromkeys((*current.element_ids, element))),
        rule_ids=tuple(dict.fromkeys((*current.rule_ids, rule))),
        reason=current.reason,
        tolerance_mm=min(known) if known else None,
    )
