from dataclasses import replace

from app.domain.element_match import ElementMatch
from app.domain.part import Element, Strategy
from app.domain.reasons import because
from app.domain.report import ForecastReport, OperationCard, TraceLink
from app.domain.route import Route


class DocumentAgent:
    name = "documents"

    def assign_sketch(
        self, cards: tuple[OperationCard, ...], elements: tuple[Element, ...], route: Route
    ) -> tuple[OperationCard, ...]:
        precise = {e.element_id for e in elements if e.precise}
        steps = [s for s in route.steps if s.kind == "machining"]
        chosen = next((s for s in reversed(steps) if precise & set(s.element_ids)), None)
        chosen = chosen or next((s for s in steps if s.element_ids), None)
        if chosen is None:
            return cards
        return tuple(
            replace(c, sketch=f"КЭ-{c.number}") if c.number == chosen.number else c for c in cards
        )

    def trace(
        self,
        elements: tuple[Element, ...],
        matches: tuple[ElementMatch, ...],
        route: Route,
        cards: tuple[OperationCard, ...],
        forecast: ForecastReport,
    ) -> tuple[TraceLink, ...]:
        element = next((e for e in elements if e.precise and e.strategy == Strategy.HOLE), None)
        element = element or next((e for e in elements if e.strategy == Strategy.HOLE), None)
        if element is None:
            return ()
        links: list[TraceLink] = []
        match = next((m for m in matches if m.element_id == element.element_id), None)
        own = element.element_id
        if match is not None:
            measured = dict(match.measured)
            links.append(
                TraceLink(
                    stage="step_model",
                    source="A01",
                    value=match.evidence,
                    element_id=own,
                    detail=because(
                        "trace_cylinder",
                        diameter=measured.get("diameter", ""),
                        x=measured.get("axis_x", ""),
                        y=measured.get("axis_y", ""),
                        depth="" if match.depth_mm is None else match.depth_mm,
                    ),
                )
            )
        for requirement in element.requirements:
            if requirement.is_designation:
                continue
            low, high = requirement.limits
            limits = f"<= {high:g}" if low is None else f"{low:.3f}..{high:.3f}"
            unit = "um" if requirement.unit == "um" else "mm"
            code = f"trace_limit_{unit}" if low is None else f"trace_range_{unit}"
            links.append(
                TraceLink(
                    stage="requirement",
                    source=f"A02 {requirement.requirement_id}",
                    value=f"{element.element_id} {requirement.parameter} {limits} "
                    f"{requirement.unit} -> {requirement.measurement_id or '-'}",
                    element_id=own,
                    detail=because(
                        code,
                        element=own,
                        parameter=requirement.parameter.replace("_", " "),
                        low="" if low is None else low,
                        high=high,
                    ),
                )
            )
        steps = [s for s in route.steps if element.element_id in s.element_ids]
        risks = {r.machine_id: r for r in forecast.risks}
        for step in steps:
            links.append(
                TraceLink(
                    stage="route",
                    source=f"A05_02 {step.operation_id}",
                    value=f"{step.number} {step.name} -> {step.machine_id} ({step.reason})",
                    element_id=own,
                    detail=because(
                        "trace_route", number=step.number, name=step.name, machine=step.machine_id
                    ),
                )
            )
            risk = risks.get(step.machine_id)
            if risk is not None:
                links.append(
                    TraceLink(
                        stage="forecast",
                        source="A08/A09",
                        value=f"{risk.machine_id} risk {risk.probability:.2f} ({risk.level}) "
                        f"at {risk.computed_at:%d.%m.%Y %H:%M}, {risk.horizon_h} h",
                        element_id=own,
                        detail=because(
                            "trace_risk",
                            machine=risk.machine_id,
                            percent=round(risk.probability * 100),
                            date=f"{risk.computed_at:%d.%m.%Y %H:%M}",
                            hours=risk.horizon_h,
                        ),
                    )
                )
            card = next((c for c in cards if c.number == step.number), None)
            for plan in card.transitions if card else ():
                tool = plan.tool.resource_id if plan.tool else "-"
                mode = (
                    f"{plan.mode.mode_id} n={plan.mode.rpm:g} F={plan.mode.feed:g}"
                    if plan.mode
                    else "-"
                )
                links.append(
                    TraceLink(
                        stage="transition",
                        source=f"A05_03 {plan.transition_id} / A06",
                        value=f"{plan.action}; {tool}; {mode}",
                        element_id=own,
                        detail=because(
                            "trace_transition",
                            action=plan.action,
                            tool=tool,
                            rpm=plan.mode.rpm,
                            feed=plan.mode.feed,
                        )
                        if plan.mode
                        else because("trace_transition_plain", action=plan.action, tool=tool),
                    )
                )
        return tuple(links)
