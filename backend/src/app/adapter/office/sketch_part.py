from reportlab.lib import colors
from reportlab.pdfgen.canvas import FILL_EVEN_ODD, Canvas
from reportlab.pdfgen.pathobject import PDFPathObject

from app.adapter.office.sketch_marks import HIGHLIGHT, HIGHLIGHT_FILL, INK, centre_lines
from app.domain.geometry import CylinderFace, Orientation, Shape

type Loop = tuple[tuple[float, float], ...]


class Project:
    def __init__(self, origin: tuple[float, float], low: tuple[float, float], scale: float) -> None:
        self.origin, self.low, self.scale = origin, low, scale

    def __call__(self, x: float, y: float) -> tuple[float, float]:
        return (
            self.origin[0] + (x - self.low[0]) * self.scale,
            self.origin[1] + (y - self.low[1]) * self.scale,
        )


def outline_path(pdf: Canvas, loops: tuple[Loop, ...], at: Project) -> PDFPathObject:
    path = pdf.beginPath()
    for loop in loops:
        path.moveTo(*at(*loop[0]))
        for point in loop[1:]:
            path.lineTo(*at(*point))
        path.close()
    return path


def outer_loop(loops: tuple[Loop, ...]) -> Loop:
    def area(loop: Loop) -> float:
        pairs = zip(loop, (*loop[1:], loop[0]), strict=True)
        return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in pairs)) / 2

    return max(loops, key=area)


def edge_middle(shape: Shape, axis: int, other: int) -> float:
    low = shape.box.low[axis]
    values = [
        point[other]
        for outline in shape.outlines
        for loop in outline.loops
        for point in loop
        if abs(point[axis] - low) < 1e-3
    ]
    if not values:
        return shape.box.low[other] + shape.box.size[other] / 2
    return (min(values) + max(values)) / 2


def draw_part(pdf: Canvas, shape: Shape, owner: dict[str, str], at: Project) -> list[CylinderFace]:
    low, size_z = shape.box.low, shape.box.size[2]
    top = max((o.level for o in shape.outlines), default=low[2])
    outlines = sorted(shape.outlines, key=lambda o: o.level)
    for outline in outlines:
        selected = outline.face_id in owner
        shade = 1 - 0.07 * (1 - (outline.level - low[2]) / max(size_z, 1))
        pdf.setFillColor(HIGHLIGHT_FILL if selected else colors.Color(shade, shade, shade))
        pdf.setStrokeColor(HIGHLIGHT if selected else INK)
        pdf.setLineWidth(1.6 if selected else 0.7)
        path = outline_path(pdf, outline.loops, at)
        pdf.drawPath(path, fill=1, stroke=1, fillMode=FILL_EVEN_ODD)
    for outline in outlines:
        if outline.face_id in owner and outline.level < top - 1e-6:
            pdf.setStrokeColor(HIGHLIGHT)
            pdf.setLineWidth(1.6)
            pdf.setDash(5, 3)
            pdf.drawPath(outline_path(pdf, (outer_loop(outline.loops),), at), fill=0, stroke=1)
            pdf.setDash()
    marked: list[CylinderFace] = []
    axes: set[tuple[float, float]] = set()
    for hole in sorted(shape.cylinders_along(Orientation.Z), key=lambda c: -c.radius):
        if hole.box.size[2] < size_z * 0.5:
            continue
        selected = hole.face_id in owner
        centre = at(hole.axis_point[0], hole.axis_point[1])
        radius = hole.radius * at.scale
        pdf.setFillColor(HIGHLIGHT_FILL if selected else colors.white)
        pdf.setStrokeColor(HIGHLIGHT if selected else INK)
        pdf.setLineWidth(1.6 if selected else 0.7)
        pdf.circle(*centre, radius, fill=1, stroke=1)
        axis = (round(hole.axis_point[0], 2), round(hole.axis_point[1], 2))
        if axis not in axes:
            centre_lines(pdf, centre, radius)
            axes.add(axis)
        if selected:
            marked.append(hole)
    return marked
