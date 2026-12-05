import re

from reportlab.lib import colors
from reportlab.pdfgen.canvas import Canvas

INK = colors.HexColor("#1d1d1b")
MUTED = colors.HexColor("#8a8f98")
HIGHLIGHT = colors.HexColor("#0e7490")
HIGHLIGHT_FILL = colors.HexColor("#d5f3f8")
ARROW = 6.0
RANGE = re.compile(r"(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)")


def number(value: float) -> str:
    return f"{value:.3f}".rstrip("0").rstrip(".").replace(".", ",")


def bounds(criterion: str) -> tuple[float, float] | None:
    found = RANGE.search(criterion)
    if found is None:
        return None
    return float(found[1].replace(",", ".")), float(found[2].replace(",", "."))


def plain(text: str) -> str:
    text = re.sub(r"(\d)\.(\d)", r"\1,\2", text)
    text = re.sub(r"\bmm\b", "мм", text)
    return re.sub(r"\bum\b", "мкм", text)


def parameter(name: str) -> str:
    return name.replace("_макс", "").replace("_мин", "").replace("_", " ")


def toleranced(coordinate: float, criterion: str | None) -> str:
    span = bounds(criterion) if criterion else None
    if span is None:
        return number(coordinate)
    low, high = span
    return f"{number((low + high) / 2)} ±{number((high - low) / 2)}"


def diameter(value: float, criterion: str | None) -> str:
    span = bounds(criterion) if criterion else None
    if span is None:
        return f"Ø{number(value)}"
    low, high = span
    if abs(low - round(low)) < 1e-6:
        return f"Ø{number(low)} +{number(high - low)}"
    return f"Ø{number(low)}…{number(high)}"


def _arrow(pdf: Canvas, tip: tuple[float, float], direction: tuple[float, float]) -> None:
    dx, dy = direction
    x, y = tip
    path = pdf.beginPath()
    path.moveTo(x, y)
    path.lineTo(x - dx * ARROW - dy * 1.6, y - dy * ARROW + dx * 1.6)
    path.lineTo(x - dx * ARROW + dy * 1.6, y - dy * ARROW - dx * 1.6)
    path.close()
    pdf.drawPath(path, fill=1, stroke=0)


def horizontal(
    pdf: Canvas,
    xs: tuple[float, float],
    feet: tuple[float, float],
    line: float,
    text: str,
    font: str,
) -> None:
    pdf.setStrokeColor(INK)
    pdf.setFillColor(INK)
    pdf.setLineWidth(0.35)
    for x, foot in zip(xs, feet, strict=True):
        pdf.line(x, foot + 2, x, line + 3)
    pdf.line(xs[0], line, xs[1], line)
    _arrow(pdf, (xs[0], line), (-1.0, 0.0))
    _arrow(pdf, (xs[1], line), (1.0, 0.0))
    pdf.setFont(font, 9)
    pdf.drawCentredString((xs[0] + xs[1]) / 2, line + 3, text)


def vertical(
    pdf: Canvas,
    ys: tuple[float, float],
    feet: tuple[float, float],
    line: float,
    text: str,
    font: str,
) -> None:
    pdf.setStrokeColor(INK)
    pdf.setFillColor(INK)
    pdf.setLineWidth(0.35)
    for y, foot in zip(ys, feet, strict=True):
        pdf.line(foot + 2, y, line + 3, y)
    pdf.line(line, ys[0], line, ys[1])
    _arrow(pdf, (line, ys[0]), (0.0, -1.0))
    _arrow(pdf, (line, ys[1]), (0.0, 1.0))
    pdf.saveState()
    pdf.translate(line - 3, (ys[0] + ys[1]) / 2)
    pdf.rotate(90)
    pdf.setFont(font, 9)
    pdf.drawCentredString(0, 0, text)
    pdf.restoreState()


def leader(
    pdf: Canvas,
    centre: tuple[float, float],
    radius: float,
    toward: tuple[float, float],
    text: str,
    font: str,
) -> None:
    cx, cy = centre
    sx = 1.0 if toward[0] >= cx else -1.0
    sy = 1.0 if toward[1] >= cy else -1.0
    start = (cx + sx * radius * 0.707, cy + sy * radius * 0.707)
    knee = (start[0] + sx * 18, start[1] + sy * 18)
    width = pdf.stringWidth(text, font, 9)
    end = knee[0] + sx * (width + 4)
    pdf.setStrokeColor(INK)
    pdf.setFillColor(INK)
    pdf.setLineWidth(0.35)
    pdf.line(*start, *knee)
    pdf.line(*knee, end, knee[1])
    _arrow(pdf, start, (-sx * 0.707, -sy * 0.707))
    pdf.setFont(font, 9)
    pdf.drawString(min(knee[0], end) + 2, knee[1] + 2, text)


def centre_lines(pdf: Canvas, centre: tuple[float, float], radius: float) -> None:
    cx, cy = centre
    reach = radius + 4
    pdf.setStrokeColor(MUTED)
    pdf.setLineWidth(0.3)
    pdf.setDash([8, 2, 1, 2])
    pdf.line(cx - reach, cy, cx + reach, cy)
    pdf.line(cx, cy - reach, cx, cy + reach)
    pdf.setDash()


def datum(
    pdf: Canvas, foot: tuple[float, float], outward: tuple[float, float], letter: str, font: str
) -> None:
    x, y = foot
    dx, dy = outward
    side = 7.0
    path = pdf.beginPath()
    path.moveTo(x - dy * side / 2, y + dx * side / 2)
    path.lineTo(x + dy * side / 2, y - dx * side / 2)
    path.lineTo(x + dx * side * 0.87, y + dy * side * 0.87)
    path.close()
    pdf.setFillColor(INK)
    pdf.setStrokeColor(INK)
    pdf.drawPath(path, fill=1, stroke=0)
    end = (x + dx * 22, y + dy * 22)
    pdf.setLineWidth(0.5)
    pdf.line(x + dx * side * 0.87, y + dy * side * 0.87, *end)
    box = (end[0] + dx * 7 - 7, end[1] + dy * 7 - 7)
    pdf.setFillColor(colors.white)
    pdf.rect(box[0], box[1], 14, 14, fill=1, stroke=1)
    pdf.setFillColor(INK)
    pdf.setFont(font, 9)
    pdf.drawCentredString(box[0] + 7, box[1] + 4, letter)
