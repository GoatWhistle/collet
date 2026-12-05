import hashlib
from datetime import datetime
from typing import Any

from app.domain.errors import InvalidCaseFile, LanguageModelUnavailable
from app.domain.inference import Effort, JsonSchema, StructuredRequest, Tier
from app.domain.part import PartTask
from app.usecase.interface import CaseFileReader, LanguageModel

SYSTEM = (
    "You read a production task (A03) for one part of a CNC machining shop and return its "
    "fields. part_id is the part designation, name its name without the designation, material "
    "as written, blank_mm and part_mm the blank and the finished part sizes in mm as X, Y, Z, "
    "batch the number of parts, elements what the task says about the elements, forecast_at "
    "the moment of the failure forecast as ISO 8601 with its UTC offset (Moscow time is +03:00 "
    "when the task says мск), horizon_h the forecast horizon in hours. Use only what the text "
    "says; put null for a field the text does not give."
)


def _sizes() -> JsonSchema:
    return {
        "type": ["array", "null"],
        "items": {"type": "number"},
        "minItems": 3,
        "maxItems": 3,
    }


TASK_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": [
        "part_id",
        "name",
        "material",
        "blank_mm",
        "part_mm",
        "batch",
        "elements",
        "forecast_at",
        "horizon_h",
    ],
    "properties": {
        "part_id": {"type": ["string", "null"]},
        "name": {"type": ["string", "null"]},
        "material": {"type": ["string", "null"]},
        "blank_mm": _sizes(),
        "part_mm": _sizes(),
        "batch": {"type": ["integer", "null"]},
        "elements": {"type": ["string", "null"]},
        "forecast_at": {"type": ["string", "null"]},
        "horizon_h": {"type": ["integer", "null"]},
    },
}


class TaskReader:
    def __init__(self, files: CaseFileReader, model: LanguageModel | None) -> None:
        self._files = files
        self._model = model
        self._cache: dict[str, PartTask] = {}

    async def read(self, data: bytes) -> PartTask:
        text = self._files.document_text(data)
        key = hashlib.sha256(text.encode()).hexdigest()
        if key in self._cache:
            return self._cache[key]
        if self._model is None:
            raise LanguageModelUnavailable()
        completion = await self._model.complete(
            StructuredRequest(
                system=SYSTEM, prompt=text, schema=TASK_SCHEMA, tier=Tier.SMART, effort=Effort.LOW
            )
        )
        task = _task(completion.output)
        self._cache[key] = task
        return task


def _task(output: dict[str, Any]) -> PartTask:
    part_id = str(output.get("part_id") or "").strip()
    moment = output.get("forecast_at")
    if not part_id or not isinstance(moment, str):
        raise InvalidCaseFile("task: part id or forecast moment not found")
    try:
        forecast_at = datetime.fromisoformat(moment)
    except ValueError as exc:
        raise InvalidCaseFile(f"task: forecast moment {moment!r} is not a date") from exc
    if forecast_at.tzinfo is None:
        raise InvalidCaseFile("task: forecast moment has no time zone")
    return PartTask(
        part_id=part_id,
        name=str(output.get("name") or "").strip(),
        material=str(output.get("material") or "").strip(),
        blank_mm=_triple(output.get("blank_mm")),
        part_mm=_triple(output.get("part_mm")),
        batch=int(output.get("batch") or 0),
        elements=str(output.get("elements") or ""),
        forecast_at=forecast_at,
        horizon_h=int(output.get("horizon_h") or 24),
    )


def _triple(value: object) -> tuple[float, float, float]:
    if not isinstance(value, list) or len(value) != 3:
        raise InvalidCaseFile("task: blank or part size not found")
    x, y, z = (float(v) for v in value)
    return x, y, z
