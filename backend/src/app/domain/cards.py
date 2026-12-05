from collections.abc import Mapping
from dataclasses import dataclass

from app.domain.element_match import ElementMatch
from app.domain.machining import Geometry, Infeasible, TransitionPlan, plan_transition
from app.domain.part import Element, Measure, PartTask, Strategy
from app.domain.reasons import Reason, because
from app.domain.reference import Catalog
from app.domain.report import ControlRow, OperationCard
from app.domain.route import Route, RouteStep

NO_SETUP = "Установка не задана агентом: нужно решение технолога"


@dataclass(frozen=True, slots=True, kw_only=True)
class RejectedStep:
    step: RouteStep
    transition_id: str
    reason: Reason


def operation_cards(
    route: Route,
    catalog: Catalog,
    task: PartTask,
    elements: tuple[Element, ...],
    matches: tuple[ElementMatch, ...],
    setups: Mapping[str, str],
) -> tuple[tuple[OperationCard, ...], tuple[RejectedStep, ...]]:
    cards: list[OperationCard] = []
    rejected: list[RejectedStep] = []
    for step in route.steps:
        card = operation_card(step, catalog, task, elements, matches, setups)
        if isinstance(card, Infeasible):
            rejected.append(
                RejectedStep(step=step, transition_id=card.transition_id, reason=card.reason)
            )
            continue
        cards.append(card)
    return tuple(cards), tuple(rejected)


def operation_card(
    step: RouteStep,
    catalog: Catalog,
    task: PartTask,
    elements: tuple[Element, ...],
    matches: tuple[ElementMatch, ...],
    setups: Mapping[str, str],
) -> OperationCard | Infeasible:
    operation = catalog.operation(step.operation_id)
    machine = catalog.machine(step.machine_id)
    if operation is None or machine is None:
        return Infeasible(transition_id="-", reason=because("operation_or_machine_missing"))
    geometry = _geometry(step, task, elements, matches)
    plans: list[TransitionPlan] = []
    for index, transition in enumerate(catalog.transitions_of(operation), start=1):
        plan = plan_transition(index, transition, machine, catalog, task.material, geometry)
        if isinstance(plan, Infeasible):
            return plan
        plans.append(plan)
    tools = {p.tool.resource_id for p in plans if p.tool is not None and p.mode is not None}
    if machine.tool_slots and len(tools) > machine.tool_slots:
        return Infeasible(
            transition_id="-",
            reason=because(
                "magazine_overflow",
                text=f"tools_{len(tools)}_exceed_magazine_{machine.tool_slots}",
                tools=len(tools),
                slots=machine.tool_slots,
            ),
        )
    selected = elements if step.kind == "control" else _elements_of(step, elements)
    return OperationCard(
        number=step.number,
        operation_id=step.operation_id,
        name=step.name,
        machine_id=step.machine_id,
        setup=setups.get(step.operation_id) or NO_SETUP,
        transitions=tuple(plans),
        controls=control_rows(selected, catalog),
        sketch=None,
    )


def _elements_of(step: RouteStep, elements: tuple[Element, ...]) -> tuple[Element, ...]:
    return tuple(e for e in elements if e.element_id in step.element_ids)


def _geometry(
    step: RouteStep,
    task: PartTask,
    elements: tuple[Element, ...],
    matches: tuple[ElementMatch, ...],
) -> Geometry:
    stock = round((task.blank_mm[2] - task.part_mm[2]) / 2, 3)
    own = _elements_of(step, elements)
    own_matches = [m for m in matches if m.element_id in step.element_ids]
    depths = [m.depth_mm for m in own_matches if m.depth_mm is not None]
    diameters = [d for e in own if (d := e.value(Measure.DIAMETER)) is not None]
    corners = [r for e in own if (r := e.value(Measure.CORNER_RADIUS)) is not None]
    openings = [
        min(sizes)
        for m in own_matches
        if m.strategy == Strategy.POCKET
        and (sizes := [v for name, v in m.measured if name in (Measure.WIDTH_X, Measure.LENGTH_Y)])
    ]
    if any(e.is_base and e.anchor[2] is not None for e in own):
        depths = []
    elif any(m.strategy == Strategy.ENVELOPE for m in own_matches):
        depths = [task.part_mm[2]]
    return Geometry(
        stock_mm=stock,
        depth_mm=max(depths) if depths else None,
        diameter_mm=min(diameters) if diameters else None,
        corner_radius_mm=min(corners) if corners else None,
        opening_mm=min(openings) if openings else None,
    )


def control_rows(elements: tuple[Element, ...], catalog: Catalog) -> tuple[ControlRow, ...]:
    rows: list[ControlRow] = []
    for element in elements:
        for requirement in element.requirements:
            if requirement.is_designation:
                continue
            low, high = requirement.limits
            unit = "мкм" if requirement.unit == "um" else requirement.unit or "мм"
            criterion = (
                f"не более {high:g} {unit}"
                if low is None
                else f"{low:.3f}–{high:.3f} {unit}".replace(".", ",")
            )
            instrument = catalog.resource(requirement.measurement_id or "")
            rows.append(
                ControlRow(
                    number=f"{len(rows) + 1:02d}",
                    element_id=element.element_id,
                    parameter=requirement.parameter,
                    requirement_id=requirement.requirement_id,
                    criterion=criterion,
                    instrument_id=requirement.measurement_id,
                    instrument=instrument.description if instrument else "не указано в A02",
                    conclusion="Подлежит измерению",
                )
            )
    return tuple(rows)
