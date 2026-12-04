import io
from collections.abc import Callable
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from app.domain.geometry import Orientation, Shape
from app.domain.report import OperationCard, RunReport

FONT = "SketchFont"
HIGHLIGHT = colors.HexColor("#d9480f")
INK = colors.HexColor("#1d1d1b")
MUTED = colors.HexColor("#8a8780")

type Project = Callable[[float, float], tuple[float, float]]


def register_font(candidates: tuple[str, ...]) -> str:
    for candidate in candidates:
        if Path(candidate).is_file():
            pdfmetrics.registerFont(TTFont(FONT, candidate))
            return FONT
    return "Helvetica"


def sketch(report: RunReport, shape: Shape, card: OperationCard, font: str) -> bytes:
    buffer = io.BytesIO()
    width, height = landscape(A4)
    pdf = Canvas(buffer, pagesize=(width, height))
    pdf.setTitle(f"{card.sketch} {report.task.part_id}")
    size_x, size_y, _ = shape.box.size
    scale = min((width * 0.55) / size_x, (height * 0.6) / size_y)
    origin = (60.0, height - 110 - size_y * scale)

    def at(x: float, y: float) -> tuple[float, float]:
        return origin[0] + x * scale, origin[1] + y * scale

    step = next(s for s in report.steps if s.number == card.number)
    faces = {
        f for m in report.geometry.matches if m.element_id in step.element_ids for f in m.face_ids
    }
    pdf.setFont(font, 14)
    pdf.drawString(40, height - 40, f"Карта эскизов {card.sketch}")
    pdf.setFont(font, 9)
    pdf.drawString(
        40,
        height - 58,
        f"Деталь {report.task.part_id}   Операция {card.number} {card.operation_id} {card.name}   "
        f"Станок {card.machine_id}   Связанная ОК: ОК-{card.number}   Масштаб ~1:{1 / scale * 2.835:.1f}",
    )
    for outline in sorted(shape.outlines, key=lambda o: o.level):
        shade = 0.95 - 0.35 * (outline.level / max(shape.box.size[2], 1))
        pdf.setFillColor(colors.Color(shade, shade, shade))
        pdf.setStrokeColor(HIGHLIGHT if outline.face_id in faces else INK)
        pdf.setLineWidth(1.6 if outline.face_id in faces else 0.6)
        for loop in outline.loops[:1]:
            path = pdf.beginPath()
            first = at(*loop[0])
            path.moveTo(*first)
            for point in loop[1:]:
                path.lineTo(*at(*point))
            path.close()
            pdf.drawPath(path, fill=1, stroke=1)
    for cylinder in shape.cylinders_along(Orientation.Z):
        if cylinder.box.size[2] < shape.box.size[2] - 1e-6:
            continue
        selected = cylinder.face_id in faces
        pdf.setStrokeColor(HIGHLIGHT if selected else INK)
        pdf.setFillColor(colors.white)
        pdf.setLineWidth(1.8 if selected else 0.6)
        cx, cy = at(cylinder.axis_point[0], cylinder.axis_point[1])
        pdf.circle(cx, cy, cylinder.radius * scale, fill=1, stroke=1)
        if selected:
            _axis_dims(pdf, at, cylinder.axis_point[0], cylinder.axis_point[1], font)
    _bases(pdf, at, size_x, size_y, font)
    _table(pdf, card, width, height, font)
    pdf.showPage()
    pdf.save()
    return buffer.getvalue()


def _axis_dims(pdf: Canvas, at: Project, x: float, y: float, font: str) -> None:
    pdf.setStrokeColor(MUTED)
    pdf.setLineWidth(0.4)
    pdf.setDash(2, 2)
    x0, y0 = at(0, y)
    x1, y1 = at(x, y)
    pdf.line(x0, y0, x1, y1)
    x2, y2 = at(x, 0)
    pdf.line(x1, y1, x2, y2)
    pdf.setDash()
    pdf.setFillColor(HIGHLIGHT)
    pdf.setFont(font, 8)
    pdf.drawString((x0 + x1) / 2, y0 + 3, f"{x:g}")
    pdf.drawString(x2 + 3, (y2 + y1) / 2, f"{y:g}")


def _bases(pdf: Canvas, at: Project, size_x: float, size_y: float, font: str) -> None:
    pdf.setFillColor(INK)
    pdf.setFont(font, 9)
    bx, by = at(0, size_y / 2)
    pdf.drawString(bx - 22, by, "Б (B)")
    for fraction in (0.25, 0.75):
        tx, ty = at(0, size_y * fraction)
        pdf.line(tx - 10, ty - 5, tx, ty)
        pdf.line(tx - 10, ty + 5, tx, ty)
    cx, cy = at(size_x / 2, 0)
    pdf.drawString(cx, cy - 22, "В (C)")
    tx, ty = at(size_x * 0.5, 0)
    pdf.line(tx - 5, ty - 10, tx, ty)
    pdf.line(tx + 5, ty - 10, tx, ty)
    ox, oy = at(size_x, size_y)
    pdf.drawString(ox - 140, oy + 10, "Опора: плоскость А (A, z = 0)")


def _table(pdf: Canvas, card: OperationCard, width: float, height: float, font: str) -> None:
    left = width * 0.66
    top = height - 110
    pdf.setFont(font, 10)
    pdf.setFillColor(INK)
    pdf.drawString(left, top, "Размеры операции")
    pdf.setFont(font, 8)
    line = top - 16
    for row in card.controls:
        pdf.drawString(left, line, f"{row.element_id} {row.parameter}: {row.criterion}")
        pdf.setFillColor(MUTED)
        pdf.drawString(left + 8, line - 10, f"{row.requirement_id}, {row.instrument_id or '—'}")
        pdf.setFillColor(INK)
        line -= 24
    pdf.drawString(left, line - 6, f"Установ: {card.setup[:70]}")
    pdf.setFillColor(HIGHLIGHT)
    pdf.drawString(left, line - 20, "Обрабатываемая поверхность выделена цветом")
