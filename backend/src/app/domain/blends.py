import math
from dataclasses import dataclass

from app.domain.element_match import POSITION_TOLERANCE_MM, ElementMatch
from app.domain.geometry import CylinderFace, Shape, SurfaceFace

PARALLEL = 0.999


@dataclass(frozen=True, slots=True, kw_only=True)
class Blend:
    kind: str
    explained_by: str | None
    detail: str


def surface_blend(surface: SurfaceFace, shape: Shape, matches: tuple[ElementMatch, ...]) -> Blend:
    if surface.kind == "cone":
        return _cone(surface, shape, matches)
    if surface.kind == "torus" and surface.minor_radius is not None:
        return Blend(
            kind="edge_fillet",
            explained_by=_owner(surface.neighbors, matches),
            detail=f"скругление R{surface.minor_radius:g} (тор, {_box(surface)})",
        )
    if surface.kind == "sphere" and surface.radius is not None:
        return Blend(
            kind="sphere", explained_by=None, detail=f"сфера R{surface.radius:g} ({_box(surface)})"
        )
    return Blend(kind=surface.kind, explained_by=None, detail=f"{surface.kind}, {_box(surface)}")


def cylinder_fillet(cylinder: CylinderFace, matches: tuple[ElementMatch, ...]) -> Blend | None:
    spans = [
        size
        for size, along in zip(cylinder.box.size, cylinder.axis, strict=True)
        if abs(along) < 1 - PARALLEL
    ]
    if not spans or min(spans) >= cylinder.diameter - 1e-4:
        return None
    return Blend(
        kind="edge_fillet",
        explained_by=_owner(cylinder.neighbors, matches),
        detail=f"скругление R{cylinder.radius:g} (часть цилиндра, ось {_axis(cylinder.axis)})",
    )


def _cone(surface: SurfaceFace, shape: Shape, matches: tuple[ElementMatch, ...]) -> Blend:
    angle = surface.half_angle_deg or 0.0
    length = _length_along(surface)
    leg = round(length * math.tan(math.radians(angle)), 3)
    hole = _coaxial_hole(surface, shape, matches)
    if hole is None:
        return Blend(
            kind="cone",
            explained_by=None,
            detail=f"конус {angle:g}°, длина {length:g} мм ({_box(surface)})",
        )
    return Blend(
        kind="hole_chamfer",
        explained_by=hole,
        detail=f"фаска {leg:g}×{angle:g}° у отверстия {hole}",
    )


def _coaxial_hole(
    surface: SurfaceFace, shape: Shape, matches: tuple[ElementMatch, ...]
) -> str | None:
    if surface.axis is None or surface.axis_point is None:
        return None
    owners = {face: m.element_id for m in matches for face in m.face_ids}
    for cylinder in shape.cylinders:
        owner = owners.get(cylinder.face_id)
        if owner is None:
            continue
        parallel = abs(sum(a * b for a, b in zip(surface.axis, cylinder.axis, strict=True)))
        offset = _offset(surface.axis_point, cylinder)
        if parallel >= PARALLEL and offset <= POSITION_TOLERANCE_MM:
            return owner
    return None


def _offset(point: tuple[float, float, float], cylinder: CylinderFace) -> float:
    delta = [a - b for a, b in zip(point, cylinder.axis_point, strict=True)]
    along = sum(d * a for d, a in zip(delta, cylinder.axis, strict=True))
    return math.sqrt(max(0.0, sum(d * d for d in delta) - along * along))


def _length_along(surface: SurfaceFace) -> float:
    axis = surface.axis or (0.0, 0.0, 1.0)
    return round(sum(abs(a) * s for a, s in zip(axis, surface.box.size, strict=True)), 3)


def _owner(neighbors: tuple[str, ...], matches: tuple[ElementMatch, ...]) -> str | None:
    return next((m.element_id for m in matches if set(m.face_ids) & set(neighbors)), None)


def _box(surface: SurfaceFace) -> str:
    return "габарит " + " x ".join(f"{v:g}" for v in surface.box.size)


def _axis(axis: tuple[float, float, float]) -> str:
    return ", ".join(f"{v:.3g}" for v in axis)
