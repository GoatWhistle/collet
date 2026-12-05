import io
import re
from pathlib import Path

from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from app.adapter.office.sketch_marks import (
    HIGHLIGHT,
    HIGHLIGHT_FILL,
    INK,
    datum,
    diameter,
    horizontal,
    leader,
    parameter,
    plain,
    toleranced,
    vertical,
)
from app.adapter.office.sketch_part import Project, draw_part, edge_middle
from app.domain.geometry import Shape
from app.domain.report import OperationCard, RunReport

FONT = "SketchFont"
WIDTH, HEIGHT = landscape(A4)
FRAME = (28.0, 14.0, WIDTH - 14.0, HEIGHT - 14.0)
SIDE = 270.0
BAND = 96.0
AREA = (FRAME[0] + 60.0, FRAME[1] + BAND + 44.0, FRAME[2] - 70.0, FRAME[3] - 40.0)
LETTERS = {"A": "А", "B": "Б", "C": "В"}


def register_font(candidates: tuple[str, ...]) -> str:
    for candidate in candidates:
        if Path(candidate).is_file():
            pdfmetrics.registerFont(TTFont(FONT, candidate))
            return FONT
    return "Helvetica"


def _scale(size_x: float, size_y: float) -> float:
    return float(min((AREA[2] - AREA[0]) / max(size_x, 1), (AREA[3] - AREA[1]) / max(size_y, 1)))


def _fit(pdf: Canvas, text: str, font: str, size: float, room: float) -> None:
    while size > 6 and pdf.stringWidth(text, font, size) > room:
        size -= 0.5
    pdf.setFont(font, size)


def _title(pdf: Canvas, report: RunReport, card: OperationCard, font: str) -> None:
    left, bottom, right = FRAME[2] - SIDE, FRAME[1], FRAME[2]
    split, row = left + 92, 22.0
    pdf.setStrokeColor(INK)
    pdf.setLineWidth(0.8)
    pdf.rect(left, bottom, SIDE, row * 3)
    pdf.setLineWidth(0.4)
    pdf.line(left, bottom + row, right, bottom + row)
    pdf.line(left, bottom + row * 2, right, bottom + row * 2)
    pdf.line(split, bottom, split, bottom + row * 3)
    cells = (
        (card.sketch or "", f"{report.task.part_id} {report.task.name}"),
        (f"Операция {card.number}", card.name),
        (f"Станок {card.machine_id}", report.task.material),
    )
    pdf.setFillColor(INK)
    for index, (first, second) in enumerate(cells):
        y = bottom + row * (2 - index) + 7
        _fit(pdf, first, font, 12 if index == 0 else 9, split - left - 12)
        pdf.drawString(left + 6, y, first)
        _fit(pdf, second, font, 9, right - split - 12)
        pdf.drawString(split + 6, y, second)


def _lines(pdf: Canvas, texts: list[str], left: float, room: float, font: str) -> float:
    y = FRAME[1] + BAND - 14
    for text in texts:
        for part in simpleSplit(text, font, 9, room):
            pdf.drawString(left, y, part)
            y -= 12
    return y


def _notes(pdf: Canvas, card: OperationCard, font: str) -> None:
    room = (FRAME[2] - SIDE - FRAME[0] - 36) / 2
    first, second = FRAME[0] + 12, FRAME[0] + 24 + room
    pdf.setFillColor(INK)
    pdf.setFont(font, 9)
    texts = [
        f"{row.element_id}  {parameter(row.parameter)} {plain(row.criterion)}"
        for row in card.controls
    ]
    _lines(pdf, texts, first, room, font)
    setup = re.sub(r"\b[ABC]\b", lambda found: LETTERS[found[0]], card.setup)
    setup = re.sub(r"\bP\d+([A-Z])\b", lambda found: f"перехода {ord(found[1]) - 64}", setup)
    y = _lines(pdf, [f"Установ: {setup}", "А: опорная плоскость снизу"], second, room, font)
    y -= 6
    left = second
    pdf.setFillColor(HIGHLIGHT_FILL)
    pdf.setStrokeColor(HIGHLIGHT)
    pdf.setLineWidth(1.4)
    pdf.rect(left, y - 2, 14, 9, fill=1, stroke=1)
    pdf.setFillColor(INK)
    pdf.drawString(left + 22, y, "обрабатываемая поверхность")


def _controls(card: OperationCard, element: str | None) -> dict[str, str]:
    found: dict[str, str] = {}
    for row in card.controls:
        if row.element_id != element:
            continue
        key = parameter(row.parameter).lower()
        if key.startswith("x"):
            found["x"] = row.criterion
        elif key.startswith("y"):
            found["y"] = row.criterion
        elif "диаметр" in key:
            found["d"] = row.criterion
    return found


def sketch(report: RunReport, shape: Shape, card: OperationCard, font: str) -> bytes:
    buffer = io.BytesIO()
    pdf = Canvas(buffer, pagesize=(WIDTH, HEIGHT))
    pdf.setTitle(f"{card.sketch} {report.task.part_id}")
    low = shape.box.low
    size_x, size_y, _ = shape.box.size
    scale = _scale(size_x, size_y)
    origin = ((AREA[0] + AREA[2] - size_x * scale) / 2, (AREA[1] + AREA[3] - size_y * scale) / 2)
    at = Project(origin, (low[0], low[1]), scale)
    step = next(s for s in report.steps if s.number == card.number)
    owner = {
        face: match.element_id
        for match in report.geometry.matches
        if match.element_id in step.element_ids
        for face in match.face_ids
    }
    pdf.setStrokeColor(INK)
    pdf.setLineWidth(0.8)
    pdf.rect(FRAME[0], FRAME[1], FRAME[2] - FRAME[0], FRAME[3] - FRAME[1])
    marked = draw_part(pdf, shape, owner, at)
    left, bottom = at(low[0], low[1])
    right, top = at(low[0] + size_x, low[1] + size_y)
    for index, hole in enumerate(marked[:3]):
        found = _controls(card, owner.get(hole.face_id))
        cx, cy = at(hole.axis_point[0], hole.axis_point[1])
        x_text = toleranced(hole.axis_point[0] - low[0], found.get("x"))
        y_text = toleranced(hole.axis_point[1] - low[1], found.get("y"))
        horizontal(pdf, (left, cx), (top, cy), top + 18 + index * 16, x_text, font)
        vertical(pdf, (bottom, cy), (right, cx), right + 18 + index * 16, y_text, font)
        middle = ((left + right) / 2, (bottom + top) / 2)
        label = diameter(hole.diameter, found.get("d"))
        leader(pdf, (cx, cy), hole.radius * scale, middle, label, font)
    side_y = edge_middle(shape, 0, 1)
    side_x = edge_middle(shape, 1, 0)
    datum(pdf, at(low[0], side_y), (-1.0, 0.0), "Б", font)
    datum(pdf, at(side_x, low[1]), (0.0, -1.0), "В", font)
    _notes(pdf, card, font)
    _title(pdf, report, card, font)
    pdf.showPage()
    pdf.save()
    return buffer.getvalue()
