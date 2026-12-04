from dataclasses import dataclass

from app.domain.geometry import CylinderFace, Orientation, PlaneFace, Shape
from app.domain.recognition import ElementMatch, Side

LEVEL_TOLERANCE_MM = 1e-6
GROUPED_KINDS = (
    "oblique_plane",
    "side_cylinder",
    "cone",
    "torus",
    "sphere",
    "freeform",
    "unexplained_floor",
)


@dataclass(frozen=True, slots=True, kw_only=True)
class ExtraFace:
    face_id: str
    kind: str
    explained_by: str | None
    detail: str


def extra_faces(shape: Shape, matches: tuple[ElementMatch, ...]) -> tuple[ExtraFace, ...]:
    used = {face for m in matches for face in m.face_ids}
    owners = {face: m.element_id for m in matches for face in m.face_ids}
    floors = {face: m.element_id for m in matches for face in m.face_ids if m.side == Side.TOP}
    floor_planes = [p for p in shape.planes if p.face_id in floors]
    holes = [c for c in shape.cylinders if c.face_id in used]
    extras: list[ExtraFace] = []
    for cylinder in shape.cylinders:
        if cylinder.face_id in used:
            continue
        if cylinder.orientation != Orientation.Z:
            extras.append(_side_cylinder(cylinder))
            continue
        owner = next(
            (floors[p.face_id] for p in floor_planes if _stands_on(cylinder, p)),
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
    low, high = shape.box.low[2], shape.box.high[2]
    for plane in shape.planes:
        if plane.face_id in used:
            continue
        if plane.orientation == Orientation.OTHER:
            normal = ", ".join(f"{v:.3g}" for v in plane.normal)
            extras.append(_extra(plane.face_id, "oblique_plane", f"plane normal ({normal})"))
            continue
        inside = low + LEVEL_TOLERANCE_MM < plane.level < high - LEVEL_TOLERANCE_MM
        if plane.orientation != Orientation.Z or not inside:
            continue
        bottom_of = next((owners[c.face_id] for c in holes if _closes(plane, c)), None)
        detail = (
            f"plane at z {plane.level:g}, x {plane.box.low[0]:g}..{plane.box.high[0]:g}, "
            f"y {plane.box.low[1]:g}..{plane.box.high[1]:g}"
        )
        kind = "hole_bottom" if bottom_of else "unexplained_floor"
        extras.append(
            ExtraFace(face_id=plane.face_id, kind=kind, explained_by=bottom_of, detail=detail)
        )
    for surface in shape.surfaces:
        size = " x ".join(f"{v:g}" for v in surface.box.size)
        extras.append(_extra(surface.face_id, surface.kind, f"{surface.kind} face, box {size}"))
    return tuple(extras)


def _extra(face_id: str, kind: str, detail: str) -> ExtraFace:
    return ExtraFace(face_id=face_id, kind=kind, explained_by=None, detail=detail)


def _side_cylinder(cylinder: CylinderFace) -> ExtraFace:
    axis = ", ".join(f"{v:.3g}" for v in cylinder.axis)
    return _extra(
        cylinder.face_id,
        "side_cylinder",
        f"cylinder R{cylinder.radius:g} with axis ({axis}), not along Z",
    )


def _stands_on(cylinder: CylinderFace, floor: PlaneFace) -> bool:
    return (
        abs(cylinder.box.low[2] - floor.level) < LEVEL_TOLERANCE_MM
        and floor.box.low[0] - 1e-6 <= cylinder.axis_point[0] <= floor.box.high[0] + 1e-6
        and floor.box.low[1] - 1e-6 <= cylinder.axis_point[1] <= floor.box.high[1] + 1e-6
    )


def _closes(plane: PlaneFace, hole: CylinderFace) -> bool:
    at_end = min(abs(plane.level - hole.box.low[2]), abs(plane.level - hole.box.high[2])) < 1e-4
    center = plane.box.center
    return (
        at_end
        and abs(center[0] - hole.axis_point[0]) <= hole.radius
        and abs(center[1] - hole.axis_point[1]) <= hole.radius
        and max(plane.box.size[0], plane.box.size[1]) <= hole.diameter + 1e-4
    )
