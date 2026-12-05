from dataclasses import replace

from app.domain.element_match import (
    POSITION_TOLERANCE_MM,
    SIZE_TOLERANCE_MM,
    ElementMatch,
    MatchStatus,
    Side,
    fits,
    match_result,
)
from app.domain.geometry import CylinderFace, Orientation, PlaneFace, Shape, orientation_of
from app.domain.part import Element, Measure, Strategy


def match_element(
    element: Element, shape: Shape, strategy: Strategy, hint: tuple[str, ...], reason: str
) -> ElementMatch:
    if strategy == Strategy.BASE:
        match = _match_base(element, shape)
    elif strategy == Strategy.ENVELOPE:
        match = _match_envelope(element, shape)
    elif strategy == Strategy.HOLE:
        match = _match_cylinder(element, shape, hint)
    elif strategy == Strategy.ABSENT:
        match = match_result(element, MatchStatus.MISSING, (), Side.TOP, "not found in the model")
    else:
        match = _match_floor(element, shape, hint, centered=strategy == Strategy.POCKET)
    return replace(match, strategy=strategy, reason=reason)


def _match_base(element: Element, shape: Shape) -> ElementMatch:
    x, y, z = element.anchor
    axis, level = (
        (Orientation.X, x)
        if x is not None
        else (Orientation.Y, y)
        if y is not None
        else (
            Orientation.Z,
            z or 0.0,
        )
    )
    faces = tuple(p.face_id for p in shape.planes_facing(axis) if abs(p.level - level) < 1e-6)
    status = MatchStatus.MATCHED if faces else MatchStatus.MISSING
    side = Side.BOTTOM if axis == Orientation.Z else Side.PERIMETER
    evidence = f"plane normal {axis.value}, level {level:g} mm, faces {', '.join(faces) or '-'}"
    return match_result(element, status, faces, side, evidence)


def _match_envelope(element: Element, shape: Shape) -> ElementMatch:
    size = shape.box.size
    expected = {Measure.SIZE_X: 0, Measure.SIZE_Y: 1, Measure.SIZE_Z: 2}
    measured = tuple((str(m), size[index]) for m, index in expected.items())
    ok = all(
        abs(size[index] - value) <= SIZE_TOLERANCE_MM
        for m, index in expected.items()
        if (value := element.value(m)) is not None
    )
    status = MatchStatus.MATCHED if ok else MatchStatus.MISMATCH
    evidence = f"bounding box {size[0]:g} x {size[1]:g} x {size[2]:g} mm"
    return match_result(element, status, (), Side.PERIMETER, evidence, measured=measured)


def _diameter(element: Element) -> float | None:
    return element.value(Measure.DIAMETER)


def _cylinder_at(element: Element, shape: Shape, hint: tuple[str, ...]) -> CylinderFace | None:
    diameter = _diameter(element)
    hinted = [c for c in shape.cylinders if c.face_id in hint]
    x, y, _ = element.anchor
    if hinted:
        candidates = hinted
    elif x is None or y is None:
        return None
    else:
        candidates = [
            c
            for c in shape.cylinders_along(Orientation.Z)
            if abs(c.axis_point[0] - x) <= POSITION_TOLERANCE_MM
            and abs(c.axis_point[1] - y) <= POSITION_TOLERANCE_MM
        ]
    if diameter is not None:
        exact = [c for c in candidates if abs(c.diameter - diameter) <= SIZE_TOLERANCE_MM]
        candidates = exact or candidates
    return max(candidates, key=lambda c: c.box.size[2], default=None)


def _match_cylinder(element: Element, shape: Shape, hint: tuple[str, ...]) -> ElementMatch:
    cylinder = _cylinder_at(element, shape, hint)
    if cylinder is None:
        return match_result(element, MatchStatus.MISSING, (), Side.TOP, "no cylinder at the axis")
    thickness = shape.box.size[2]
    low, high = _with_chamfers(cylinder, shape)
    through = low <= shape.box.low[2] + 1e-6 and high >= shape.box.high[2] - 1e-6
    side = Side.TOP if through or high >= shape.box.high[2] - 1e-6 else Side.BOTTOM
    if through:
        side = Side.BOTH
    measured = (
        (str(Measure.DIAMETER), cylinder.diameter),
        (str(Measure.AXIS_X), cylinder.axis_point[0]),
        (str(Measure.AXIS_Y), cylinder.axis_point[1]),
    )
    status = MatchStatus.MATCHED if fits(element, measured) else MatchStatus.MISMATCH
    diameter = _diameter(element)
    if diameter is not None and abs(cylinder.diameter - diameter) > SIZE_TOLERANCE_MM:
        status = MatchStatus.MISMATCH
    evidence = (
        f"cylinder {cylinder.surface_id} radius {cylinder.radius:g} (D {cylinder.diameter:g}) "
        f"axis ({cylinder.axis_point[0]:g}; {cylinder.axis_point[1]:g}), "
        f"z {low:g}..{high:g}{', through' if through else ''}"
    )
    return match_result(
        element,
        status,
        (cylinder.face_id,),
        side,
        evidence,
        depth=thickness if through else round(high - low, 4),
        measured=measured,
    )


def _match_floor(
    element: Element, shape: Shape, hint: tuple[str, ...], *, centered: bool
) -> ElementMatch:
    x, y, z = element.anchor
    floors = [p for p in shape.planes_facing(Orientation.Z) if p.face_id in hint]
    if not floors:
        if z is None:
            return match_result(
                element, MatchStatus.MISSING, (), Side.TOP, "no z level in requirements"
            )
        floors = _floors_at(shape, z, x, y, centered=centered)
    if not floors:
        return match_result(element, MatchStatus.MISSING, (), Side.TOP, f"no floor at z {z:g}")
    floor = floors[0]
    depth = round(shape.box.high[2] - floor.level, 4)
    measured = _floor_measures(floor, shape, depth)
    evidence = (
        f"plane {floor.face_id} at z {floor.level:g}, x {floor.box.low[0]:g}..{floor.box.high[0]:g}"
        f", y {floor.box.low[1]:g}..{floor.box.high[1]:g}, depth {depth:g} mm"
    )
    status = MatchStatus.MATCHED if fits(element, measured) else MatchStatus.MISMATCH
    return match_result(element, status, (floor.face_id,), Side.TOP, evidence, depth, measured)


def _floors_at(
    shape: Shape, z: float, x: float | None, y: float | None, *, centered: bool
) -> list[PlaneFace]:
    floors = [p for p in shape.planes_facing(Orientation.Z) if abs(p.level - z) <= 1e-6]
    if centered and x is not None and y is not None:
        return [
            p
            for p in floors
            if abs(p.box.center[0] - x) <= POSITION_TOLERANCE_MM
            and abs(p.box.center[1] - y) <= POSITION_TOLERANCE_MM
        ]
    if x is not None:
        return [p for p in floors if p.box.low[0] - 1e-6 <= x <= p.box.high[0] + 1e-6]
    return floors


def _floor_measures(floor: PlaneFace, shape: Shape, depth: float) -> tuple[tuple[str, float], ...]:
    width_x, length_y, _ = floor.box.size
    return (
        (str(Measure.WIDTH_X), width_x),
        (str(Measure.LENGTH_Y), length_y),
        (str(Measure.DEPTH_FROM_TOP), depth),
        (str(Measure.CENTER_X), floor.box.center[0]),
        (str(Measure.CENTER_Y), floor.box.center[1]),
        (str(Measure.WIDTH_FROM_XMAX), round(shape.box.high[0] - floor.box.low[0], 4)),
    )


def _with_chamfers(cylinder: CylinderFace, shape: Shape) -> tuple[float, float]:
    low, high = cylinder.box.low[2], cylinder.box.high[2]
    cones = [
        s
        for s in shape.surfaces
        if s.kind == "cone"
        and s.axis is not None
        and s.axis_point is not None
        and orientation_of(s.axis) == Orientation.Z
        and abs(s.axis_point[0] - cylinder.axis_point[0]) <= POSITION_TOLERANCE_MM
        and abs(s.axis_point[1] - cylinder.axis_point[1]) <= POSITION_TOLERANCE_MM
    ]
    for cone in sorted(cones, key=lambda s: s.box.low[2], reverse=True):
        if abs(cone.box.high[2] - low) <= 1e-4:
            low = cone.box.low[2]
    for cone in sorted(cones, key=lambda s: s.box.low[2]):
        if abs(cone.box.low[2] - high) <= 1e-4:
            high = cone.box.high[2]
    return low, high
