import math

from OCP.Bnd import Bnd_Box
from OCP.BRep import BRep_Tool
from OCP.BRepAdaptor import BRepAdaptor_Curve
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepTools import BRepTools_WireExplorer
from OCP.GeomAbs import GeomAbs_CurveType
from OCP.TopAbs import TopAbs_Orientation, TopAbs_WIRE
from OCP.TopExp import TopExp_Explorer
from OCP.TopoDS import TopoDS, TopoDS_Edge, TopoDS_Face, TopoDS_Shape

from app.domain.geometry import Box

type Vec = tuple[float, float, float]

SEGMENTS_PER_TURN = 32
SPLINE_SAMPLES = 16


def exact_box(shape: TopoDS_Shape) -> Box:
    bounds = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, bounds, False, False)
    low, high = bounds.CornerMin(), bounds.CornerMax()
    return Box(
        low=(round(low.X(), 4), round(low.Y(), 4), round(low.Z(), 4)),
        high=(round(high.X(), 4), round(high.Y(), 4), round(high.Z(), 4)),
    )


def face_loops(face: TopoDS_Face) -> list[list[Vec]]:
    loops: list[list[Vec]] = []
    wires = TopExp_Explorer(face, TopAbs_WIRE)
    while wires.More():
        points: list[Vec] = []
        edges = BRepTools_WireExplorer(TopoDS.Wire(wires.Current()), face)
        while edges.More():
            segment = edge_points(edges.Current())
            if edges.Orientation() == TopAbs_Orientation.TopAbs_REVERSED:
                segment = segment[::-1]
            points.extend(segment if not points else segment[1:])
            edges.Next()
        if points:
            loops.append(points)
        wires.Next()
    return loops


def edge_points(edge: TopoDS_Edge) -> list[Vec]:
    if BRep_Tool.Degenerated_s(edge):
        return []
    curve = BRepAdaptor_Curve(edge)
    first, last = curve.FirstParameter(), curve.LastParameter()
    kind = curve.GetType()
    if kind == GeomAbs_CurveType.GeomAbs_Line:
        params = [first, last]
    elif kind in (GeomAbs_CurveType.GeomAbs_Circle, GeomAbs_CurveType.GeomAbs_Ellipse):
        steps = max(2, math.ceil(SEGMENTS_PER_TURN * (last - first) / (2 * math.pi)))
        params = [first + (last - first) * i / steps for i in range(steps + 1)]
    else:
        params = [first + (last - first) * i / SPLINE_SAMPLES for i in range(SPLINE_SAMPLES + 1)]
    points: list[Vec] = []
    for param in params:
        point = curve.Value(param)
        points.append((round(point.X(), 6), round(point.Y(), 6), round(point.Z(), 6)))
    return points
