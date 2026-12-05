import io
import re
import zipfile
from datetime import datetime, timedelta, timezone

from app.adapter.casefiles.docx_text import paragraphs, table_rows
from app.domain.errors import InvalidCaseFile
from app.domain.part import PartTask

MOSCOW = timezone(timedelta(hours=3))
NUMBER = r"(\d+(?:[.,]\d+)?)"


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


def document_text(data: bytes) -> str:
    if not zipfile.is_zipfile(io.BytesIO(data)):
        return data.decode("utf-8-sig")
    lines = paragraphs(data)
    lines.extend(" | ".join(cell for cell in row if cell) for row in table_rows(data))
    return "\n".join(line for line in lines if line)


def _dims(text: str) -> tuple[float, float, float]:
    values = [float(v.replace(",", ".")) for v in re.findall(NUMBER, text)]
    if len(values) < 3:
        raise InvalidCaseFile(f"task: dimensions not found in {text!r}")
    return values[0], values[1], values[2]


def _first_number(text: str) -> float | None:
    match = re.search(NUMBER, text)
    return float(match.group(1).replace(",", ".")) if match else None
