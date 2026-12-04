from app.adapter.step.curves import Resolver, Vec
from app.adapter.step.entities import Entity, StepSyntaxError, parse_entities
from app.domain.errors import InvalidStepModel
from app.domain.geometry import (
    CylinderFace,
    Orientation,
    Outline,
    PlaneFace,
    Shape,
    SurfaceFace,
    box_of,
    merge_boxes,
    orientation_of,
)

FACE_KINDS = ("ADVANCED_FACE", "FACE_SURFACE")
BOUND_KINDS = ("FACE_BOUND", "FACE_OUTER_BOUND")
SURFACE_KINDS = {
    "CONICAL_SURFACE": "cone",
    "TOROIDAL_SURFACE": "torus",
    "SPHERICAL_SURFACE": "sphere",
}
FREEFORM = "freeform"


class StepReader:
    def read(self, text: str) -> Shape:
        try:
            entities = parse_entities(text)
            return _build(entities)
        except KeyError as exc:
            raise InvalidStepModel(
                f"STEP model is incomplete: entity #{exc.args[0]} is referenced but missing"
            ) from exc
        except (
            StepSyntaxError,
            IndexError,
            AssertionError,
            ValueError,
            TypeError,
        ) as exc:
            raise InvalidStepModel(f"STEP model could not be read: {exc}") from exc


def _build(entities: dict[int, Entity]) -> Shape:
    resolver = Resolver(entities)
    planes: list[PlaneFace] = []
    cylinders: list[CylinderFace] = []
    outlines: list[Outline] = []
    surfaces: list[SurfaceFace] = []
    for entity in entities.values():
        if entity.kind not in FACE_KINDS:
            continue
        loops = _loops(resolver, entity)
        points = [p for loop in loops for p in loop]
        if not points:
            continue
        surface = resolver.find(entity.args[2])
        face_id = f"#{entity.entity_id}"
        box = box_of(points)
        if surface is None:
            surfaces.append(SurfaceFace(face_id=face_id, kind=FREEFORM, box=box))
        elif surface.kind == "PLANE":
            frame = resolver.frame(surface.args[1])
            planes.append(PlaneFace(face_id=face_id, normal=frame.axis, box=box))
            if orientation_of(frame.axis) == Orientation.Z:
                outlines.append(_outline(face_id, box.low[2], loops))
        elif surface.kind == "CYLINDRICAL_SURFACE":
            frame = resolver.frame(surface.args[1])
            radius = surface.args[2]
            assert isinstance(radius, float)
            cylinders.append(
                CylinderFace(
                    face_id=face_id,
                    surface_id=f"#{surface.entity_id}",
                    radius=radius,
                    axis_point=frame.origin,
                    axis=frame.axis,
                    box=box,
                )
            )
        elif surface.kind == "CONICAL_SURFACE":
            frame = resolver.frame(surface.args[1])
            surfaces.append(
                SurfaceFace(
                    face_id=face_id, kind="cone", box=box, axis_point=frame.origin, axis=frame.axis
                )
            )
        else:
            kind = SURFACE_KINDS.get(surface.kind, FREEFORM)
            surfaces.append(SurfaceFace(face_id=face_id, kind=kind, box=box))
    faces = [p.box for p in planes] + [c.box for c in cylinders] + [s.box for s in surfaces]
    if not faces:
        raise InvalidStepModel("STEP model has no faces with readable boundaries")
    return Shape(
        box=merge_boxes(faces),
        planes=tuple(planes),
        cylinders=tuple(cylinders),
        outlines=tuple(outlines),
        entity_count=len(entities),
        surfaces=tuple(surfaces),
    )


def _loops(resolver: Resolver, face: Entity) -> list[list[Vec]]:
    bounds = face.args[1]
    assert isinstance(bounds, list)
    loops: list[list[Vec]] = []
    for bound_ref in bounds:
        bound = resolver.get(bound_ref)
        if bound.kind not in BOUND_KINDS:
            continue
        loop = resolver.get(bound.args[1])
        if loop.kind != "EDGE_LOOP":
            continue
        edges = loop.args[1]
        assert isinstance(edges, list)
        points: list[Vec] = []
        for oriented_ref in edges:
            oriented = resolver.get(oriented_ref)
            edge = resolver.get(oriented.args[3])
            segment = resolver.edge_points(edge)
            if oriented.args[4] == "F":
                segment = segment[::-1]
            points.extend(segment if not points else segment[1:])
        loops.append(points)
    return loops


def _outline(face_id: str, level: float, loops: list[list[Vec]]) -> Outline:
    return Outline(
        face_id=face_id,
        level=level,
        loops=tuple(tuple((round(p[0], 3), round(p[1], 3)) for p in loop) for loop in loops),
    )
