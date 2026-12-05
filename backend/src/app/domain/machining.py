import math
from dataclasses import dataclass

from app.domain.policy import ShopPolicy, Stage, ToolKind, TransitionTraits
from app.domain.reference import Catalog, CuttingMode, Machine, Resource, Transition


@dataclass(frozen=True, slots=True, kw_only=True)
class Mode:
    mode_id: str
    rpm: float
    feed: float
    depth: float | None
    passes: int
    rpm_range: tuple[float, float]
    feed_range: tuple[float, float]
    depth_range: tuple[float, float] | None
    limited_by_machine: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class TransitionPlan:
    number: str
    transition_id: str
    action: str
    tool: Resource | None
    holder: Resource | None
    fixtures: tuple[Resource, ...]
    mode: Mode | None
    checks: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class Infeasible:
    transition_id: str
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Geometry:
    stock_mm: float
    depth_mm: float | None
    diameter_mm: float | None
    corner_radius_mm: float | None
    opening_mm: float | None = None


def plan_transition(
    index: int,
    transition: Transition,
    machine: Machine,
    catalog: Catalog,
    material: str,
    geometry: Geometry,
) -> TransitionPlan | Infeasible:
    tool = catalog.resource(transition.tool_id) if transition.tool_id else None
    if transition.tool_id and tool is None:
        return Infeasible(transition_id=transition.transition_id, reason="tool_not_in_catalog")
    if tool is not None and tool.machine_ids and machine.machine_id not in tool.machine_ids:
        return Infeasible(
            transition_id=transition.transition_id,
            reason=f"tool_{tool.resource_id}_not_for_{machine.machine_id}",
        )
    fixtures = tuple(r for f in transition.fixture_ids if (r := catalog.resource(f)) is not None)
    bad_fixture = next(
        (f for f in fixtures if f.machine_ids and machine.machine_id not in f.machine_ids), None
    )
    if bad_fixture is not None and machine.machine_id in catalog.policy.machining_machines:
        return Infeasible(
            transition_id=transition.transition_id,
            reason=f"fixture_{bad_fixture.resource_id}_not_for_{machine.machine_id}",
        )
    checks: list[str] = []
    tool_issue = _tool_issue(tool, geometry, catalog.policy, transition, checks)
    if tool_issue is not None:
        return Infeasible(transition_id=transition.transition_id, reason=tool_issue)
    mode: Mode | None = None
    if transition.cutting_mode_id:
        reference = catalog.mode(transition.cutting_mode_id)
        if reference is None:
            return Infeasible(transition_id=transition.transition_id, reason="mode_not_in_catalog")
        chosen = choose_mode(reference, machine, material, geometry, transition, catalog.policy)
        if isinstance(chosen, str):
            return Infeasible(transition_id=transition.transition_id, reason=chosen)
        mode = chosen
        checks.append("mode_within_reference_and_machine_limits")
    return TransitionPlan(
        number=f"{index:02d}",
        transition_id=transition.transition_id,
        action=transition.action,
        tool=tool,
        holder=_holder(catalog, tool, machine),
        fixtures=fixtures,
        mode=mode,
        checks=tuple(checks),
    )


def _tool_issue(
    tool: Resource | None,
    geometry: Geometry,
    policy: ShopPolicy,
    transition: Transition,
    checks: list[str],
) -> str | None:
    if tool is None:
        return None
    reach = geometry.depth_mm
    if tool.work_length_mm is not None and reach is not None:
        if tool.work_length_mm < reach:
            return f"tool_{tool.resource_id}_too_short_{tool.work_length_mm:g}<{reach:g}"
        checks.append(f"reach_ok:{tool.work_length_mm:g}>={reach:g}")
    drilling = policy.tool_kind(tool.resource_id) == ToolKind.DRILL
    reaming = policy.tool_kind(tool.resource_id) == ToolKind.REAMER
    if geometry.diameter_mm is not None and tool.diameter_mm is not None:
        if reaming and abs(tool.diameter_mm - geometry.diameter_mm) > 0.01:
            return f"reamer_{tool.diameter_mm:g}_does_not_fit_hole_{geometry.diameter_mm:g}"
        if drilling and tool.diameter_mm > geometry.diameter_mm + 0.01:
            return f"drill_{tool.diameter_mm:g}_larger_than_hole_{geometry.diameter_mm:g}"
        prep_drill = policy.traits(transition.transition_id).pre_ream
        if drilling and not prep_drill and abs(tool.diameter_mm - geometry.diameter_mm) > 0.01:
            return f"drill_{tool.diameter_mm:g}_does_not_match_hole_{geometry.diameter_mm:g}"
        checks.append(f"diameter_ok:{tool.diameter_mm:g}/{geometry.diameter_mm:g}")
    if geometry.corner_radius_mm is not None and tool.diameter_mm is not None:
        if tool.diameter_mm / 2 > geometry.corner_radius_mm + 1e-6:
            return f"tool_radius_{tool.diameter_mm / 2:g}>corner_{geometry.corner_radius_mm:g}"
        checks.append(f"corner_ok:R{tool.diameter_mm / 2:g}<=R{geometry.corner_radius_mm:g}")
    if geometry.opening_mm is not None and tool.diameter_mm is not None:
        if tool.diameter_mm > geometry.opening_mm + 1e-6:
            return (
                f"tool_{tool.resource_id}_diameter_{tool.diameter_mm:g}"
                f"_wider_than_pocket_{geometry.opening_mm:g}"
            )
        checks.append(f"opening_ok:{tool.diameter_mm:g}<={geometry.opening_mm:g}")
    return None


def choose_mode(
    reference: CuttingMode,
    machine: Machine,
    material: str,
    geometry: Geometry,
    transition: Transition,
    policy: ShopPolicy,
) -> Mode | str:
    if reference.material.strip().lower() != material.strip().lower():
        return f"mode_{reference.cutting_mode_id}_material_{reference.material}"
    if reference.machine_ids and machine.machine_id not in reference.machine_ids:
        return f"mode_{reference.cutting_mode_id}_not_for_{machine.machine_id}"
    rpm_high = min(reference.rpm[1], machine.max_spindle_rpm or reference.rpm[1])
    feed_high = min(reference.feed[1], machine.max_feed_mm_min or reference.feed[1])
    if rpm_high < reference.rpm[0] or feed_high < reference.feed[0]:
        return f"machine_{machine.machine_id}_below_mode_{reference.cutting_mode_id}"
    depth, passes = _depth(reference, geometry, policy.traits(transition.transition_id), policy)
    return Mode(
        mode_id=reference.cutting_mode_id,
        rpm=_round_to(reference.rpm[0] + (rpm_high - reference.rpm[0]) / 2, 50),
        feed=_round_to(reference.feed[0] + (feed_high - reference.feed[0]) / 2, 5),
        depth=depth,
        passes=passes,
        rpm_range=reference.rpm,
        feed_range=reference.feed,
        depth_range=reference.depth,
        limited_by_machine=rpm_high < reference.rpm[1] or feed_high < reference.feed[1],
    )


def _depth(
    reference: CuttingMode, geometry: Geometry, traits: TransitionTraits, policy: ShopPolicy
) -> tuple[float | None, int]:
    if reference.depth is None:
        return None, 1
    low, high = reference.depth
    allowance = policy.finish_allowance_mm if policy.finish_allowance_mm is not None else low
    if traits.stage == Stage.FINISH:
        return round(min(max(allowance, low), high), 2), 1
    total = geometry.stock_mm if geometry.depth_mm is None else geometry.depth_mm
    if traits.stage == Stage.ROUGH:
        total = max(total - allowance, low)
    passes = max(1, math.ceil(total / high - 1e-9))
    return round(max(total / passes, low), 2), passes


def _holder(catalog: Catalog, tool: Resource | None, machine: Machine) -> Resource | None:
    if tool is None:
        return None
    return next(
        (
            r
            for holder_id in catalog.policy.holder_of(tool.resource_id)
            if (r := catalog.resource(holder_id)) is not None
            and (not r.machine_ids or machine.machine_id in r.machine_ids)
        ),
        None,
    )


def _round_to(value: float, step: int) -> float:
    return float(round(value / step) * step)
