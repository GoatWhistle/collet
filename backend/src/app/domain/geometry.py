from dataclasses import dataclass
from enum import StrEnum

AXIS_TOLERANCE = 0.999


class Orientation(StrEnum):
    X = "x"
    Y = "y"
    Z = "z"
    OTHER = "other"


@dataclass(frozen=True, slots=True, kw_only=True)
class Box:
    low: tuple[float, float, float]
    high: tuple[float, float, float]

    @property
    def size(self) -> tuple[float, float, float]:
        return (
            round(self.high[0] - self.low[0], 4),
            round(self.high[1] - self.low[1], 4),
            round(self.high[2] - self.low[2], 4),
        )

    @property
    def center(self) -> tuple[float, float, float]:
        return (
            round((self.high[0] + self.low[0]) / 2, 4),
            round((self.high[1] + self.low[1]) / 2, 4),
            round((self.high[2] + self.low[2]) / 2, 4),
        )


@dataclass(frozen=True, slots=True, kw_only=True)
class PlaneFace:
    face_id: str
    normal: tuple[float, float, float]
    box: Box
    neighbors: tuple[str, ...] = ()

    @property
    def orientation(self) -> Orientation:
        return orientation_of(self.normal)

    @property
    def level(self) -> float:
        index = {"x": 0, "y": 1, "z": 2}.get(self.orientation.value, 2)
        return self.box.low[index]


@dataclass(frozen=True, slots=True, kw_only=True)
class CylinderFace:
    face_id: str
    surface_id: str
    radius: float
    axis_point: tuple[float, float, float]
    axis: tuple[float, float, float]
    box: Box
    neighbors: tuple[str, ...] = ()

    @property
    def orientation(self) -> Orientation:
        return orientation_of(self.axis)

    @property
    def diameter(self) -> float:
        return round(self.radius * 2, 4)


@dataclass(frozen=True, slots=True, kw_only=True)
class SurfaceFace:
    face_id: str
    kind: str
    box: Box
    axis_point: tuple[float, float, float] | None = None
    axis: tuple[float, float, float] | None = None
    radius: float | None = None
    minor_radius: float | None = None
    half_angle_deg: float | None = None
    neighbors: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True, kw_only=True)
class Outline:
    face_id: str
    level: float
    loops: tuple[tuple[tuple[float, float], ...], ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class Shape:
    box: Box
    planes: tuple[PlaneFace, ...]
    cylinders: tuple[CylinderFace, ...]
    outlines: tuple[Outline, ...]
    entity_count: int
    surfaces: tuple[SurfaceFace, ...] = ()

    def planes_facing(self, orientation: Orientation) -> tuple[PlaneFace, ...]:
        return tuple(p for p in self.planes if p.orientation == orientation)

    def cylinders_along(self, orientation: Orientation) -> tuple[CylinderFace, ...]:
        return tuple(c for c in self.cylinders if c.orientation == orientation)


def orientation_of(vector: tuple[float, float, float]) -> Orientation:
    x, y, z = (abs(v) for v in vector)
    if z >= AXIS_TOLERANCE:
        return Orientation.Z
    if x >= AXIS_TOLERANCE:
        return Orientation.X
    if y >= AXIS_TOLERANCE:
        return Orientation.Y
    return Orientation.OTHER


def merge_boxes(boxes: list[Box]) -> Box:
    return Box(
        low=(
            min(b.low[0] for b in boxes),
            min(b.low[1] for b in boxes),
            min(b.low[2] for b in boxes),
        ),
        high=(
            max(b.high[0] for b in boxes),
            max(b.high[1] for b in boxes),
            max(b.high[2] for b in boxes),
        ),
    )


def box_of(points: list[tuple[float, float, float]]) -> Box:
    return Box(
        low=(
            round(min(p[0] for p in points), 4),
            round(min(p[1] for p in points), 4),
            round(min(p[2] for p in points), 4),
        ),
        high=(
            round(max(p[0] for p in points), 4),
            round(max(p[1] for p in points), 4),
            round(max(p[2] for p in points), 4),
        ),
    )
