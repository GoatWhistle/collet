from dataclasses import fields, is_dataclass
from datetime import datetime
from enum import Enum

from app.domain.report import RunReport
from app.usecase.dto import JsonObject, JsonValue


def report_to_json(report: RunReport) -> JsonObject:
    value = to_json(report)
    assert isinstance(value, dict)
    return value


def to_json(value: object) -> JsonValue:
    if is_dataclass(value) and not isinstance(value, type):
        return {f.name: to_json(getattr(value, f.name)) for f in fields(value)}
    if isinstance(value, Enum):
        return str(value.value)
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, (list, tuple)):
        return [to_json(item) for item in value]
    if isinstance(value, dict):
        return {str(k): to_json(v) for k, v in value.items()}
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def reason_text(value: JsonValue) -> str:
    if isinstance(value, dict):
        return str(value.get("text") or value.get("code") or "")
    return "" if value is None else str(value)
