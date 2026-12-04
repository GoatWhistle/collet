import math
from dataclasses import dataclass

from app.adapter.step.entities import Entity, Ref, StepArg

type Vec = tuple[float, float, float]

ARC_SEGMENTS_PER_TURN = 32


@dataclass(frozen=True, slots=True)
class Frame:
    origin: Vec
    axis: Vec
    ref: Vec

    @property
    def side(self) -> Vec:
        return _cross(self.axis, self.ref)


class Resolver:
    def __init__(self, entities: dict[int, Entity]) -> None:
        self._entities = entities

    def find(self, arg: StepArg) -> Entity | None:
        return self._entities.get(arg.target) if isinstance(arg, Ref) else None

    def get(self, arg: StepArg) -> Entity:
        if not isinstance(arg, Ref):
            raise TypeError(f"Expected reference, got {arg!r}")
        return self._entities[arg.target]

    def point(self, arg: StepArg) -> Vec:
        coords = self.get(arg).args[1]
        assert isinstance(coords, list)
        values = [float(c) for c in coords if isinstance(c, float)]
        return values[0], values[1], values[2] if len(values) > 2 else 0.0

    def direction(self, arg: StepArg | None, default: Vec) -> Vec:
        if arg is None:
            return default
        vector = self.point(arg)
        length = math.sqrt(sum(v * v for v in vector)) or 1.0
        return vector[0] / length, vector[1] / length, vector[2] / length

    def frame(self, arg: StepArg) -> Frame:
        placement = self.get(arg)
        args = placement.args
        axis = self.direction(args[2] if len(args) > 2 else None, (0.0, 0.0, 1.0))
        ref = self.direction(args[3] if len(args) > 3 else None, _any_normal(axis))
        return Frame(origin=self.point(args[1]), axis=axis, ref=ref)

    def vertex(self, arg: StepArg) -> Vec:
        return self.point(self.get(arg).args[1])

    def edge_points(self, edge: Entity) -> list[Vec]:
        start = self.vertex(edge.args[1])
        end = self.vertex(edge.args[2])
        target = edge.args[3]
        if not isinstance(target, Ref) or target.target not in self._entities:
            return [start, end]
        curve = self.get(target)
        same_sense = edge.args[4] != "F"
        if curve.kind == "SURFACE_CURVE" or curve.kind == "SEAM_CURVE":
            inner = curve.args[1]
            if not isinstance(inner, Ref) or inner.target not in self._entities:
                return [start, end]
            curve = self.get(inner)
        if curve.kind == "CIRCLE":
            radius = curve.args[2]
            assert isinstance(radius, float)
            frame = self.frame(curve.args[1])
            return _arc(frame, radius, start, end, same_sense)
        if curve.kind == "B_SPLINE_CURVE_WITH_KNOTS":
            controls = curve.args[2]
            assert isinstance(controls, list)
            return [start, *(self.point(c) for c in controls[1:-1]), end]
        return [start, end]


def _arc(frame: Frame, radius: float, start: Vec, end: Vec, same_sense: bool) -> list[Vec]:
    first = _angle(frame, start)
    last = _angle(frame, end)
    if not same_sense:
        first, last = last, first
    sweep = (last - first) % (2 * math.pi)
    if sweep < 1e-9:
        sweep = 2 * math.pi
    steps = max(2, math.ceil(ARC_SEGMENTS_PER_TURN * sweep / (2 * math.pi)))
    offsets = {sweep * i / steps for i in range(steps + 1)}
    side = frame.side
    for index in range(3):
        extreme = math.atan2(side[index], frame.ref[index])
        for angle in (extreme, extreme + math.pi):
            offset = (angle - first) % (2 * math.pi)
            if offset < sweep:
                offsets.add(offset)
    points = [_on_circle(frame, radius, first + offset) for offset in sorted(offsets)]
    return points if same_sense else points[::-1]


def _angle(frame: Frame, point: Vec) -> float:
    rel = _sub(point, frame.origin)
    return math.atan2(_dot(rel, frame.side), _dot(rel, frame.ref))


def _on_circle(frame: Frame, radius: float, angle: float) -> Vec:
    c, s = math.cos(angle) * radius, math.sin(angle) * radius
    return (
        round(frame.origin[0] + c * frame.ref[0] + s * frame.side[0], 6),
        round(frame.origin[1] + c * frame.ref[1] + s * frame.side[1], 6),
        round(frame.origin[2] + c * frame.ref[2] + s * frame.side[2], 6),
    )


def _any_normal(axis: Vec) -> Vec:
    return (1.0, 0.0, 0.0) if abs(axis[0]) < 0.9 else (0.0, 1.0, 0.0)


def _sub(a: Vec, b: Vec) -> Vec:
    return a[0] - b[0], a[1] - b[1], a[2] - b[2]


def _dot(a: Vec, b: Vec) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a: Vec, b: Vec) -> Vec:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )
