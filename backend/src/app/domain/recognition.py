from dataclasses import dataclass
from enum import StrEnum

from app.domain.geometry import CylinderFace, Orientation, PlaneFace, Shape
from app.domain.part import Element

POSITION_TOLERANCE_MM = 0.05
SIZE_TOLERANCE_MM = 0.05


class MatchStatus(StrEnum):
    MATCHED = "matched"
    MISMATCH = "mismatch"
    MISSING = "missing"


class Side(StrEnum):
    TOP = "top"
    BOTTOM = "bottom"
    PERIMETER = "perimeter"
    BOTH = "both"


@dataclass(frozen=True, slots=True, kw_only=True)
class ElementMatch:
    element_id: str
    feature_type: str
    status: MatchStatus
    face_ids: tuple[str, ...]
    side: Side
    depth_mm: float | None
    measured: tuple[tuple[str, float], ...]
    evidence: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ExtraFace:
    face_id: str
    kind: str
    explained_by: str | None
    detail: str


def match_element(element: Element, shape: Shape) -> ElementMatch:
    kind = element.feature_type.lower()
    if element.is_base:
        return _match_base(element, shape)
    if "габарит" in kind:
        return _match_envelope(element, shape)
    if "отверст" in kind:
        return _match_cylinder(element, shape)
    if "карман" in kind:
        return _match_floor(element, shape, centered=True)
    if "уступ" in kind:
        return _match_floor(element, shape, centered=False)
    cylinder = _cylinder_at(element, shape)
    if cylinder is not None:
        return _match_cylinder(element, shape)
    return _match_floor(element, shape, centered=False)


def _result(
    element: Element,
    status: MatchStatus,
    faces: tuple[str, ...],
    side: Side,
    evidence: str,
    depth: float | None = None,
    measured: tuple[tuple[str, float], ...] = (),
) -> ElementMatch:
    return ElementMatch(
        element_id=element.element_id,
        feature_type=element.feature_type,
        status=status,
        face_ids=faces,
        side=side,
        depth_mm=depth,
        measured=measured,
        evidence=evidence,
    )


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
    return _result(element, status, faces, side, evidence)


def _match_envelope(element: Element, shape: Shape) -> ElementMatch:
    size = shape.box.size
    expected = {"Габарит_X": 0, "Габарит_Y": 1, "Толщина_Z": 2}
    measured = tuple((name, size[index]) for name, index in expected.items())
    ok = all(
        abs(size[index] - value) <= SIZE_TOLERANCE_MM
        for name, index in expected.items()
        if (value := element.value(name)) is not None
    )
    status = MatchStatus.MATCHED if ok else MatchStatus.MISMATCH
    evidence = f"bounding box {size[0]:g} x {size[1]:g} x {size[2]:g} mm"
    return _result(element, status, (), Side.PERIMETER, evidence, measured=measured)


def _cylinder_at(element: Element, shape: Shape) -> CylinderFace | None:
    x, y, _ = element.anchor
    if x is None or y is None:
        return None
    diameter = element.value("Диаметр")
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


def _match_cylinder(element: Element, shape: Shape) -> ElementMatch:
    cylinder = _cylinder_at(element, shape)
    if cylinder is None:
        return _result(element, MatchStatus.MISSING, (), Side.TOP, "no cylinder at the axis")
    thickness = shape.box.size[2]
    low, high = cylinder.box.low[2], cylinder.box.high[2]
    through = low <= shape.box.low[2] + 1e-6 and high >= shape.box.high[2] - 1e-6
    side = Side.TOP if through or high >= shape.box.high[2] - 1e-6 else Side.BOTTOM
    if through:
        side = Side.BOTH
    diameter = element.value("Диаметр")
    status = MatchStatus.MATCHED
    if diameter is not None and abs(cylinder.diameter - diameter) > SIZE_TOLERANCE_MM:
        status = MatchStatus.MISMATCH
    evidence = (
        f"cylinder {cylinder.surface_id} radius {cylinder.radius:g} (D {cylinder.diameter:g}) "
        f"axis ({cylinder.axis_point[0]:g}; {cylinder.axis_point[1]:g}), "
        f"z {low:g}..{high:g}{', through' if through else ''}"
    )
    return _result(
        element,
        status,
        (cylinder.face_id,),
        side,
        evidence,
        depth=thickness if through else round(high - low, 4),
        measured=(
            ("Диаметр", cylinder.diameter),
            ("X_оси", cylinder.axis_point[0]),
            ("Y_оси", cylinder.axis_point[1]),
        ),
    )


def _match_floor(element: Element, shape: Shape, *, centered: bool) -> ElementMatch:
    x, y, z = element.anchor
    if z is None:
        return _result(element, MatchStatus.MISSING, (), Side.TOP, "no z level in requirements")
    floors = [p for p in shape.planes_facing(Orientation.Z) if abs(p.level - z) <= 1e-6]
    if centered and x is not None and y is not None:
        floors = [
            p
            for p in floors
            if abs(p.box.center[0] - x) <= POSITION_TOLERANCE_MM
            and abs(p.box.center[1] - y) <= POSITION_TOLERANCE_MM
        ]
    elif x is not None:
        floors = [p for p in floors if p.box.low[0] - 1e-6 <= x <= p.box.high[0] + 1e-6]
    if not floors:
        return _result(element, MatchStatus.MISSING, (), Side.TOP, f"no floor at z {z:g}")
    floor = floors[0]
    depth = round(shape.box.high[2] - floor.level, 4)
    measured = _floor_measures(floor, shape, depth)
    evidence = (
        f"plane {floor.face_id} at z {floor.level:g}, x {floor.box.low[0]:g}..{floor.box.high[0]:g}"
        f", y {floor.box.low[1]:g}..{floor.box.high[1]:g}, depth {depth:g} mm"
    )
    return _result(
        element, MatchStatus.MATCHED, (floor.face_id,), Side.TOP, evidence, depth, measured
    )


def _floor_measures(floor: PlaneFace, shape: Shape, depth: float) -> tuple[tuple[str, float], ...]:
    width_x, length_y, _ = floor.box.size
    return (
        ("Ширина_X", width_x),
        ("Длина_Y", length_y),
        ("Глубина_от_верха", depth),
        ("X_центра", floor.box.center[0]),
        ("Y_центра", floor.box.center[1]),
        ("Ширина_от_торца_Xmax", round(shape.box.high[0] - floor.box.low[0], 4)),
    )


def extra_faces(shape: Shape, matches: tuple[ElementMatch, ...]) -> tuple[ExtraFace, ...]:
    used = {face for m in matches for face in m.face_ids}
    floors = {face: m.element_id for m in matches for face in m.face_ids if m.side == Side.TOP}
    floor_planes = [p for p in shape.planes if p.face_id in floors]
    extras: list[ExtraFace] = []
    for cylinder in shape.cylinders:
        if cylinder.face_id in used:
            continue
        owner = next(
            (
                floors[p.face_id]
                for p in floor_planes
                if abs(cylinder.box.low[2] - p.level) < 1e-6
                and p.box.low[0] - 1e-6 <= cylinder.axis_point[0] <= p.box.high[0] + 1e-6
                and p.box.low[1] - 1e-6 <= cylinder.axis_point[1] <= p.box.high[1] + 1e-6
            ),
            None,
        )
        detail = (
            f"cylinder R{cylinder.radius:g} axis ({cylinder.axis_point[0]:g}; "
            f"{cylinder.axis_point[1]:g}) z {cylinder.box.low[2]:g}..{cylinder.box.high[2]:g}"
        )
        kind = "corner_fillet" if owner else "unexplained_cylinder"
        extras.append(
            ExtraFace(face_id=cylinder.face_id, kind=kind, explained_by=owner, detail=detail)
        )
    return tuple(extras)
