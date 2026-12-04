from collections.abc import Collection, Mapping
from dataclasses import dataclass

from app.domain.errors import ModelFailure
from app.domain.inference import JsonSchema

MAX_ATTENTION = 3

BRIEFING_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["summary", "stations", "attention"],
    "properties": {
        "summary": {"type": "string"},
        "stations": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["machine_id", "note"],
                "properties": {"machine_id": {"type": "string"}, "note": {"type": "string"}},
            },
        },
        "attention": {"type": "array", "items": {"type": "string"}},
    },
}


@dataclass(frozen=True, slots=True, kw_only=True)
class StationNote:
    machine_id: str
    note: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Briefing:
    summary: str
    stations: tuple[StationNote, ...]
    attention: tuple[str, ...]


def briefing_from_output(output: Mapping[str, object], machine_ids: Collection[str]) -> Briefing:
    summary = output.get("summary")
    stations = output.get("stations")
    attention = output.get("attention")
    if not isinstance(summary, str) or not summary.strip():
        raise ModelFailure("Language model failed: briefing has no summary")
    if not isinstance(stations, list) or not isinstance(attention, list):
        raise ModelFailure("Language model failed: briefing lists are missing")
    notes: dict[str, StationNote] = {}
    for item in stations:
        if not isinstance(item, Mapping):
            continue
        machine_id, note = item.get("machine_id"), item.get("note")
        if not isinstance(machine_id, str) or not isinstance(note, str) or not note.strip():
            continue
        if machine_id in machine_ids and machine_id not in notes:
            notes[machine_id] = StationNote(machine_id=machine_id, note=note.strip())
    return Briefing(
        summary=summary.strip(),
        stations=tuple(notes.values()),
        attention=tuple(
            text.strip() for text in attention if isinstance(text, str) and text.strip()
        )[:MAX_ATTENTION],
    )
