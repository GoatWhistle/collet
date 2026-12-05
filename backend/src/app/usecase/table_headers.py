import csv
import io
import json
from typing import Any

from app.domain.errors import InvalidCaseFile, LanguageModelUnavailable
from app.domain.inference import Effort, JsonSchema, StructuredRequest, Tier
from app.usecase.interface import LanguageModel

COLUMNS: dict[str, tuple[str, ...]] = {
    "requirements": (
        "requirement_id",
        "part_id",
        "element_id",
        "feature_type",
        "locator",
        "x_mm",
        "y_mm",
        "z_mm",
        "parameter",
        "nominal_or_limit",
        "lower_deviation",
        "upper_deviation",
        "unit",
        "reference_bases",
        "measurement_id",
        "note",
    ),
    "machines": (
        "machine_id",
        "model",
        "equipment_type",
        "cnc_type",
        "available",
        "operation_ids",
        "capacity_x_mm",
        "capacity_y_mm",
        "capacity_z_mm",
        "tool_slots",
        "max_spindle_rpm",
        "max_feed_mm_min",
        "positioning_limit_mm",
        "constraints",
    ),
    "operations": (
        "operation_id",
        "operation_name",
        "method",
        "machine_ids",
        "transition_ids",
        "control",
        "measurement_ids",
        "setup_min_per_batch",
        "piece_min",
        "note",
    ),
    "transitions": (
        "transition_id",
        "operation_id",
        "action",
        "tool_id",
        "fixture_ids",
        "cutting_resource_id",
    ),
    "resources": (
        "resource_id",
        "category",
        "description",
        "diameter_mm",
        "work_length_mm",
        "machine_ids",
        "note",
    ),
    "modes": (
        "cutting_resource_id",
        "material",
        "tool_id",
        "machine_ids",
        "n_min_rpm",
        "n_max_rpm",
        "feed_min_mm_min",
        "feed_max_mm_min",
        "ap_min_mm",
        "ap_max_mm",
        "note",
    ),
    "readings": (
        "machine_id",
        "timestamp",
        "state",
        "operating_hours_h",
        "spindle_load_pct",
        "spindle_temp_c",
        "vibration_rms_mm_s",
        "warning_count",
    ),
    "events": ("event_id", "machine_id", "started_at", "ended_at", "event_type", "cause_code"),
    "availability": ("machine_id", "available"),
}
REQUIRED: dict[str, tuple[str, ...]] = {
    "requirements": (
        "requirement_id",
        "element_id",
        "feature_type",
        "parameter",
        "nominal_or_limit",
    ),
    "machines": ("machine_id", "available", "operation_ids"),
    "operations": ("operation_id", "operation_name", "machine_ids", "transition_ids"),
    "transitions": ("transition_id", "operation_id", "action"),
    "resources": ("resource_id", "category", "description"),
    "modes": ("cutting_resource_id", "material", "tool_id", "n_min_rpm", "n_max_rpm"),
    "readings": ("machine_id", "timestamp", "state", "spindle_temp_c", "vibration_rms_mm_s"),
    "events": ("event_id", "machine_id", "started_at", "event_type"),
    "availability": ("machine_id", "available"),
}
FLAGS = ("available",)
CANONICAL_FLAGS = {"yes", "no", "true", "false", "1", "0"}
SAMPLE_ROWS = 3

SYSTEM = (
    "You map the columns of a CSV file from a CNC machining shop to the columns the planner "
    "expects. For every expected column give the source header that holds the same data, or "
    "null when the file has none. Lists inside a cell are separated by |. For the column "
    "available also list the cell values that mean yes and those that mean no."
)

HEADER_SCHEMA: JsonSchema = {
    "type": "object",
    "additionalProperties": False,
    "required": ["columns", "yes_values", "no_values"],
    "properties": {
        "columns": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["column", "source"],
                "properties": {
                    "column": {"type": "string"},
                    "source": {"type": ["string", "null"]},
                },
            },
        },
        "yes_values": {"type": "array", "items": {"type": "string"}},
        "no_values": {"type": "array", "items": {"type": "string"}},
    },
}


class TableHeaders:
    def __init__(self, model: LanguageModel | None) -> None:
        self._model = model
        self._cache: dict[str, dict[str, Any]] = {}

    async def canonical(self, kind: str, data: bytes) -> bytes:
        required = REQUIRED[kind]
        rows = _rows(data, kind)
        header = rows[0] if rows else []
        expected = COLUMNS[kind]
        flags = [f for f in FLAGS if f in expected]
        if set(required) <= set(header) and all(
            row[header.index(f)].strip().lower() in CANONICAL_FLAGS
            for row in rows[1:]
            for f in flags
            if f in header and header.index(f) < len(row)
        ):
            identity = {"columns": [{"column": c, "source": c} for c in expected]}
            return _rebuilt(rows, expected, identity)
        if self._model is None:
            raise LanguageModelUnavailable()
        prompt = json.dumps(
            {
                "table": kind,
                "expected": expected,
                "header": header,
                "rows": rows[1 : 1 + SAMPLE_ROWS],
            },
            ensure_ascii=False,
        )
        if prompt not in self._cache:
            completion = await self._model.complete(
                StructuredRequest(
                    system=SYSTEM,
                    prompt=prompt,
                    schema=HEADER_SCHEMA,
                    tier=Tier.FAST,
                    effort=Effort.LOW,
                )
            )
            self._cache[prompt] = completion.output
        return _rebuilt(rows, expected, self._cache[prompt])


def _rows(data: bytes, kind: str) -> list[list[str]]:
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise InvalidCaseFile(f"{kind}: file is not UTF-8") from exc
    try:
        delimiter = csv.Sniffer().sniff(text.split("\n", 1)[0], delimiters=",;\t").delimiter
    except csv.Error:
        delimiter = ","
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    return [row for row in reader if any(c.strip() for c in row)]


def _rebuilt(rows: list[list[str]], expected: tuple[str, ...], mapping: dict[str, Any]) -> bytes:
    header = rows[0] if rows else []
    sources = {
        str(item.get("column")): str(item.get("source"))
        for item in mapping.get("columns") or ()
        if isinstance(item, dict) and item.get("source") in header
    }
    yes = {str(v).strip().lower() for v in mapping.get("yes_values") or ()}
    no = {str(v).strip().lower() for v in mapping.get("no_values") or ()}
    columns = [c for c in expected if c in sources]
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(columns)
    for row in rows[1:]:
        values = []
        for column in columns:
            index = header.index(sources[column])
            cell = row[index].strip() if index < len(row) else ""
            if column in FLAGS and cell.lower() in yes | no:
                cell = "yes" if cell.lower() in yes else "no"
            values.append(cell)
        writer.writerow(values)
    return buffer.getvalue().encode("utf-8")
