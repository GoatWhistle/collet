import math
import os
import tempfile
from dataclasses import replace

from OCP.BRepAdaptor import BRepAdaptor_Surface
from OCP.collections import (
    IndexedDataMap_TopoDS_Shape_List_TopoDS_Shape_TopTools_ShapeMapHasher as EdgeFaces,
)
from OCP.collections import IndexedMap_TopoDS_Shape_TopTools_ShapeMapHasher as FaceIndex
from OCP.GeomAbs import GeomAbs_SurfaceType
from OCP.gp import gp_Ax1, gp_Dir, gp_Pnt
from OCP.IFSelect import IFSelect_ReturnStatus
from OCP.STEPControl import STEPControl_Reader
from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE
from OCP.TopExp import TopExp
from OCP.TopoDS import TopoDS, TopoDS_Shape

from app.adapter.step.occt_edges import Vec, exact_box, face_loops
from app.domain.errors import InvalidStepModel
from app.domain.geometry import (
    Box,
    CylinderFace,
    Orientation,
    Outline,
    PlaneFace,
    Shape,
    SurfaceFace,
    merge_boxes,
    orientation_of,
)

Surface = GeomAbs_SurfaceType
NAMED_KINDS = {
    Surface.GeomAbs_Cone: "cone",
    Surface.GeomAbs_Torus: "torus",
    Surface.GeomAbs_Sphere: "sphere",
}
FREEFORM = "freeform"


class OcctStepReader:
    def read(self, text: str) -> Shape:
        shape, entities = _load(text)
        faces = FaceIndex()
        TopExp.MapShapes_s(shape, TopAbs_FACE, faces)
        if faces.Size() == 0:
            raise InvalidStepModel("STEP model has no faces")
        neighbors = _neighbors(shape, faces)
        planes: list[PlaneFace] = []
        cylinders: list[CylinderFace] = []
        outlines: list[Outline] = []
        surfaces: list[SurfaceFace] = []
        for index in range(1, faces.Size() + 1):
            face = TopoDS.Face(faces.FindKey(index))
            face_id = f"F{index}"
            near = neighbors.get(index, ())
            box = exact_box(face)
            surface = BRepAdaptor_Surface(face)
            kind = surface.GetType()
            if kind == Surface.GeomAbs_Plane:
                normal = _vec(surface.Plane().Axis().Direction())
                planes.append(PlaneFace(face_id=face_id, normal=normal, box=box, neighbors=near))
                if orientation_of(normal) == Orientation.Z:
                    outlines.append(_outline(face_id, box.low[2], face_loops(face)))
            elif kind == Surface.GeomAbs_Cylinder:
                cylinder = surface.Cylinder()
                point, axis = _axis(cylinder.Axis())
                cylinders.append(
                    CylinderFace(
                        face_id=face_id,
                        surface_id=face_id,
                        radius=round(cylinder.Radius(), 6),
                        axis_point=point,
                        axis=axis,
                        box=box,
                        neighbors=near,
                    )
                )
            else:
                surfaces.append(_surface(face_id, surface, box, near))
        boxes = [p.box for p in planes] + [c.box for c in cylinders] + [s.box for s in surfaces]
        return Shape(
            box=merge_boxes(boxes),
            planes=tuple(planes),
            cylinders=tuple(cylinders),
            outlines=tuple(outlines),
            entity_count=entities,
            surfaces=tuple(surfaces),
        )


def _load(text: str) -> tuple[TopoDS_Shape, int]:
    handle, path = tempfile.mkstemp(suffix=".step")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as stream:
            stream.write(text)
        reader = STEPControl_Reader()
        if reader.ReadFile(path) != IFSelect_ReturnStatus.IFSelect_RetDone:
            raise InvalidStepModel("STEP model could not be read")
        if reader.TransferRoots() == 0:
            raise InvalidStepModel("STEP model has no transferable shapes")
        shape = reader.OneShape()
        entities = reader.StepModel().NbEntities()
    finally:
        os.unlink(path)
    if shape.IsNull():
        raise InvalidStepModel("STEP model has no shape")
    return shape, entities


def _neighbors(shape: TopoDS_Shape, faces: FaceIndex) -> dict[int, tuple[str, ...]]:
    edges = EdgeFaces()
    TopExp.MapShapesAndAncestors_s(shape, TopAbs_EDGE, TopAbs_FACE, edges)
    linked: dict[int, set[int]] = {}
    for position in range(1, edges.Size() + 1):
        owners = {faces.FindIndex(face) for face in edges.FindFromIndex(position)}
        owners.discard(0)
        for owner in owners:
            linked.setdefault(owner, set()).update(owners - {owner})
    return {owner: tuple(f"F{i}" for i in sorted(other)) for owner, other in linked.items()}


def _surface(
    face_id: str, surface: BRepAdaptor_Surface, box: Box, near: tuple[str, ...]
) -> SurfaceFace:
    kind = surface.GetType()
    base = SurfaceFace(
        face_id=face_id, kind=NAMED_KINDS.get(kind, FREEFORM), box=box, neighbors=near
    )
    if kind == Surface.GeomAbs_Cone:
        cone = surface.Cone()
        point, axis = _axis(cone.Axis())
        return replace(
            base,
            axis_point=point,
            axis=axis,
            radius=round(cone.RefRadius(), 6),
            half_angle_deg=round(math.degrees(abs(cone.SemiAngle())), 3),
        )
    if kind == Surface.GeomAbs_Torus:
        torus = surface.Torus()
        point, axis = _axis(torus.Axis())
        return replace(
            base,
            axis_point=point,
            axis=axis,
            radius=round(torus.MajorRadius(), 6),
            minor_radius=round(torus.MinorRadius(), 6),
        )
    if kind == Surface.GeomAbs_Sphere:
        sphere = surface.Sphere()
        return replace(
            base,
            axis_point=_vec(sphere.Location()),
            radius=round(sphere.Radius(), 6),
        )
    return base


def _axis(axis: gp_Ax1) -> tuple[Vec, Vec]:
    return _vec(axis.Location()), _vec(axis.Direction())


def _vec(value: gp_Pnt | gp_Dir) -> Vec:
    return round(value.X(), 6), round(value.Y(), 6), round(value.Z(), 6)


def _outline(face_id: str, level: float, loops: list[list[Vec]]) -> Outline:
    return Outline(
        face_id=face_id,
        level=level,
        loops=tuple(tuple((round(p[0], 3), round(p[1], 3)) for p in loop) for loop in loops),
    )
