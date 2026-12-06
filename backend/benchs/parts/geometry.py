from pathlib import Path

from OCP.BRep import BRep_Tool
from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut, BRepAlgoAPI_Fuse
from OCP.BRepFilletAPI import BRepFilletAPI_MakeFillet
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox, BRepPrimAPI_MakeCylinder
from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt
from OCP.IFSelect import IFSelect_RetDone
from OCP.Interface import Interface_Static
from OCP.ShapeUpgrade import ShapeUpgrade_UnifySameDomain
from OCP.STEPControl import STEPControl_AsIs, STEPControl_Writer
from OCP.TopAbs import TopAbs_EDGE
from OCP.TopExp import TopExp, TopExp_Explorer
from OCP.TopoDS import TopoDS, TopoDS_Edge, TopoDS_Shape

from benchs.parts.spec import PartSpec, Pocket

OVERRUN = 1.0
TOLERANCE = 1e-6


def _box(low: tuple[float, float, float], high: tuple[float, float, float]) -> TopoDS_Shape:
    return BRepPrimAPI_MakeBox(gp_Pnt(*low), gp_Pnt(*high)).Shape()


def _cylinder(x: float, y: float, z: float, diameter: float, height: float) -> TopoDS_Shape:
    axis = gp_Ax2(gp_Pnt(x, y, z), gp_Dir(0, 0, 1))
    return BRepPrimAPI_MakeCylinder(axis, diameter / 2, height).Shape()


def _fuse(shape: TopoDS_Shape, tool: TopoDS_Shape) -> TopoDS_Shape:
    operation = BRepAlgoAPI_Fuse(shape, tool)
    operation.Build()
    if not operation.IsDone():
        raise RuntimeError("boolean fuse failed")
    return operation.Shape()


def _slot(pocket: Pocket, top: float) -> TopoDS_Shape:
    bottom = top - pocket.depth
    height = pocket.depth + OVERRUN
    reach = (max(pocket.width, pocket.length) - 2 * pocket.radius) / 2
    along_x = pocket.width >= pocket.length
    dx, dy = (reach, 0.0) if along_x else (0.0, reach)
    diameter = 2 * pocket.radius
    shape = _cylinder(pocket.x - dx, pocket.y - dy, bottom, diameter, height)
    if reach <= TOLERANCE:
        return shape
    shape = _fuse(shape, _cylinder(pocket.x + dx, pocket.y + dy, bottom, diameter, height))
    half = (reach, pocket.radius) if along_x else (pocket.radius, reach)
    low = (pocket.x - half[0], pocket.y - half[1], bottom)
    high = (pocket.x + half[0], pocket.y + half[1], top + OVERRUN)
    unify = ShapeUpgrade_UnifySameDomain(_fuse(shape, _box(low, high)), True, True, False)
    unify.Build()
    return unify.Shape()


def _pocket(pocket: Pocket, top: float) -> TopoDS_Shape:
    if 2 * pocket.radius >= min(pocket.width, pocket.length) - TOLERANCE:
        return _slot(pocket, top)
    low = (pocket.x - pocket.width / 2, pocket.y - pocket.length / 2, top - pocket.depth)
    high = (pocket.x + pocket.width / 2, pocket.y + pocket.length / 2, top + OVERRUN)
    tool = _box(low, high)
    fillet = BRepFilletAPI_MakeFillet(tool)
    explorer = TopExp_Explorer(tool, TopAbs_EDGE)
    while explorer.More():
        edge = TopoDS.Edge(explorer.Current())
        explorer.Next()
        if _vertical(edge):
            fillet.Add(pocket.radius, edge)
    return fillet.Shape()


def _vertical(edge: TopoDS_Edge) -> bool:
    first = BRep_Tool.Pnt_s(TopExp.FirstVertex_s(edge))
    last = BRep_Tool.Pnt_s(TopExp.LastVertex_s(edge))
    return (
        abs(first.X() - last.X()) < TOLERANCE
        and abs(first.Y() - last.Y()) < TOLERANCE
        and abs(first.Z() - last.Z()) > TOLERANCE
    )


def _cut(shape: TopoDS_Shape, tool: TopoDS_Shape) -> TopoDS_Shape:
    operation = BRepAlgoAPI_Cut(shape, tool)
    operation.Build()
    if not operation.IsDone():
        raise RuntimeError("boolean cut failed")
    return operation.Shape()


def build_solid(spec: PartSpec) -> TopoDS_Shape:
    x, y, z = spec.size
    shape = _box((0, 0, 0), (x, y, z))
    for pocket in spec.pockets:
        shape = _cut(shape, _pocket(pocket, z))
    for hole in spec.holes:
        height = z + 2 * OVERRUN
        shape = _cut(shape, _cylinder(hole.x, hole.y, -OVERRUN, hole.diameter, height))
    for bore in spec.counterbores:
        hole = spec.hole(bore.hole_id)
        shape = _cut(shape, _cylinder(hole.x, hole.y, -OVERRUN, bore.diameter, bore.depth + 1))
    if spec.ledge is not None:
        ledge = spec.ledge
        low = (x - ledge.width, -OVERRUN, z - ledge.depth)
        shape = _cut(shape, _box(low, (x + OVERRUN, y + OVERRUN, z + OVERRUN)))
    return shape


def write_step(shape: TopoDS_Shape, path: Path) -> None:
    Interface_Static.SetCVal_s("write.step.schema", "AP214")
    writer = STEPControl_Writer()
    writer.Transfer(shape, STEPControl_AsIs)
    if writer.Write(str(path)) != IFSelect_RetDone:
        raise RuntimeError(f"STEP write failed: {path}")
