import re
from datetime import datetime, timedelta, timezone

from app.adapter.casefiles.docx_text import paragraphs, table_rows
from app.domain.errors import InvalidCaseFile
from app.domain.part import PartTask
from app.domain.reference import Norm

MOSCOW = timezone(timedelta(hours=3))
NUMBER = r"(\d+(?:[.,]\d+)?)"
NORM_LINE = re.compile(r"^([NU]\d{2})\.\s*(.+)$")


def task(data: bytes) -> PartTask:
    try:
        fields = {row[0]: row[1] for row in table_rows(data) if len(row) >= 2}
    except (KeyError, ValueError) as exc:
        raise InvalidCaseFile(f"task: {exc}") from exc
    part = fields.get("Деталь", "")
    part_id, _, name = part.partition("·")
    forecast = fields.get("Момент прогноза", "")
    when = re.search(r"(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})", forecast)
    horizon = re.search(r"(\d+)\s*час", forecast)
    if not part_id.strip() or when is None:
        raise InvalidCaseFile("task: part id or forecast moment not found")
    day, month, year, hour, minute = (int(g) for g in when.groups())
    return PartTask(
        part_id=part_id.strip(),
        name=name.strip(),
        material=fields.get("Материал", "").strip(),
        blank_mm=_dims(fields.get("Заготовка", "")),
        part_mm=_dims(fields.get("Габариты детали", "")),
        batch=int(_first_number(fields.get("Партия", "")) or 0),
        elements=fields.get("Элементы", ""),
        forecast_at=datetime(year, month, day, hour, minute, tzinfo=MOSCOW),
        horizon_h=int(horizon.group(1)) if horizon else 24,
    )


def norms(data: bytes) -> tuple[Norm, ...]:
    section = ""
    result: list[Norm] = []
    for line in paragraphs(data):
        match = NORM_LINE.match(line)
        if match is None:
            if len(line) < 60 and not line.startswith("Материал"):
                section = line
            continue
        result.append(Norm(norm_id=match.group(1), section=section, text=match.group(2)))
    if not result:
        raise InvalidCaseFile("norms: no N/U items found")
    return tuple(result)


def _dims(text: str) -> tuple[float, float, float]:
    values = [float(v.replace(",", ".")) for v in re.findall(NUMBER, text)]
    if len(values) < 3:
        raise InvalidCaseFile(f"task: dimensions not found in {text!r}")
    return values[0], values[1], values[2]


def _first_number(text: str) -> float | None:
    match = re.search(NUMBER, text)
    return float(match.group(1).replace(",", ".")) if match else None
