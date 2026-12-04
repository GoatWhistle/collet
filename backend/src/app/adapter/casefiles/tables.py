import csv
import io
from collections.abc import Iterator
from datetime import datetime

from app.domain.errors import InvalidCaseFile
from app.domain.part import Requirement
from app.domain.reference import (
    CuttingMode,
    FeatureRule,
    Machine,
    MachineEvent,
    Operation,
    Reading,
    Resource,
    Transition,
)

type Row = dict[str, str]


def rows(data: bytes, required: tuple[str, ...], label: str) -> Iterator[Row]:
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise InvalidCaseFile(f"{label}: file is not UTF-8") from exc
    reader = csv.DictReader(io.StringIO(text))
    missing = [c for c in required if c not in (reader.fieldnames or [])]
    if missing:
        raise InvalidCaseFile(f"{label}: missing columns {', '.join(missing)}")
    for row in reader:
        yield {k: (v or "").strip() for k, v in row.items() if k is not None}


def ids(value: str) -> tuple[str, ...]:
    return tuple(part.strip() for part in value.split("|") if part.strip())


def number(value: str) -> float | None:
    return float(value) if value else None


def requirements(data: bytes) -> tuple[Requirement, ...]:
    needed = ("requirement_id", "element_id", "feature_type", "parameter", "nominal_or_limit")
    result = []
    for row in rows(data, needed, "requirements"):
        raw = row["nominal_or_limit"].strip()
        try:
            nominal, designation = float(raw), None
        except ValueError:
            if not raw:
                continue
            nominal, designation = 0.0, raw
        result.append(
            Requirement(
                requirement_id=row["requirement_id"],
                part_id=row.get("part_id", ""),
                element_id=row["element_id"],
                feature_type=row["feature_type"],
                locator=row.get("locator", ""),
                x_mm=number(row.get("x_mm", "")),
                y_mm=number(row.get("y_mm", "")),
                z_mm=number(row.get("z_mm", "")),
                parameter=row["parameter"],
                nominal=nominal,
                lower_deviation=number(row.get("lower_deviation", "")),
                upper_deviation=number(row.get("upper_deviation", "")),
                unit=row.get("unit", ""),
                reference_bases=ids(row.get("reference_bases", "")),
                measurement_id=row.get("measurement_id") or None,
                note=row.get("note", ""),
                designation=designation,
            )
        )
    if not result:
        raise InvalidCaseFile("requirements: no rows")
    return tuple(result)


def machines(data: bytes) -> tuple[Machine, ...]:
    needed = ("machine_id", "available", "operation_ids")
    return tuple(
        Machine(
            machine_id=r["machine_id"],
            model=r.get("model", ""),
            equipment_type=r.get("equipment_type", ""),
            cnc_type=r.get("cnc_type", ""),
            available=r["available"].lower() in ("yes", "true", "1", "да"),
            operation_ids=ids(r["operation_ids"]),
            capacity_mm=(
                number(r.get("capacity_x_mm", "")) or 0.0,
                number(r.get("capacity_y_mm", "")) or 0.0,
                number(r.get("capacity_z_mm", "")) or 0.0,
            ),
            tool_slots=int(number(r.get("tool_slots", "")) or 0),
            max_spindle_rpm=number(r.get("max_spindle_rpm", "")),
            max_feed_mm_min=number(r.get("max_feed_mm_min", "")),
            positioning_limit_mm=number(r.get("positioning_limit_mm", "")),
            constraints=r.get("constraints", ""),
        )
        for r in rows(data, needed, "machines")
    )


def operations(data: bytes) -> tuple[Operation, ...]:
    needed = ("operation_id", "operation_name", "machine_ids", "transition_ids")
    return tuple(
        Operation(
            operation_id=r["operation_id"],
            name=r["operation_name"],
            method=r.get("method", ""),
            machine_ids=ids(r["machine_ids"]),
            transition_ids=ids(r["transition_ids"]),
            control=r.get("control", ""),
            measurement_ids=ids(r.get("measurement_ids", "")),
            setup_min=number(r.get("setup_min_per_batch", "")) or 0.0,
            piece_min=number(r.get("piece_min", "")) or 0.0,
            note=r.get("note", ""),
        )
        for r in rows(data, needed, "operations")
    )


def transitions(data: bytes) -> tuple[Transition, ...]:
    needed = ("transition_id", "operation_id", "action")
    return tuple(
        Transition(
            transition_id=r["transition_id"],
            operation_id=r["operation_id"],
            action=r["action"],
            tool_id=r.get("tool_id") or None,
            fixture_ids=ids(r.get("fixture_ids", "")),
            cutting_mode_id=r.get("cutting_resource_id") or None,
        )
        for r in rows(data, needed, "transitions")
    )


def resources(data: bytes) -> tuple[Resource, ...]:
    needed = ("resource_id", "category", "description")
    return tuple(
        Resource(
            resource_id=r["resource_id"],
            category=r["category"],
            description=r["description"],
            diameter_mm=number(r.get("diameter_mm", "")),
            work_length_mm=number(r.get("work_length_mm", "")),
            machine_ids=ids(r.get("machine_ids", "")),
            note=r.get("note", ""),
        )
        for r in rows(data, needed, "resources")
    )


def modes(data: bytes) -> tuple[CuttingMode, ...]:
    needed = ("cutting_resource_id", "material", "tool_id", "n_min_rpm", "n_max_rpm")
    result = []
    for r in rows(data, needed, "cutting modes"):
        ap_min, ap_max = number(r.get("ap_min_mm", "")), number(r.get("ap_max_mm", ""))
        result.append(
            CuttingMode(
                cutting_mode_id=r["cutting_resource_id"],
                material=r["material"],
                tool_id=r["tool_id"],
                machine_ids=ids(r.get("machine_ids", "")),
                rpm=(float(r["n_min_rpm"]), float(r["n_max_rpm"])),
                feed=(float(r["feed_min_mm_min"]), float(r["feed_max_mm_min"])),
                depth=(ap_min, ap_max) if ap_min is not None and ap_max is not None else None,
                note=r.get("note", ""),
            )
        )
    return tuple(result)


def feature_rules(data: bytes) -> tuple[FeatureRule, ...]:
    needed = ("rule_id", "feature_type", "precision_only", "operation_ids", "rationale")
    return tuple(
        FeatureRule(
            rule_id=r["rule_id"],
            feature_type=r["feature_type"],
            precision_only=r["precision_only"] == "yes",
            operation_ids=ids(r["operation_ids"]),
            rationale=r["rationale"],
        )
        for r in rows(data, needed, "feature rules")
    )


def readings(data: bytes) -> tuple[Reading, ...]:
    needed = ("machine_id", "timestamp", "state", "spindle_temp_c", "vibration_rms_mm_s")
    return tuple(
        Reading(
            machine_id=r["machine_id"],
            taken_at=datetime.fromisoformat(r["timestamp"]),
            state=r["state"],
            operating_hours=number(r.get("operating_hours_h", "")) or 0.0,
            spindle_load_pct=number(r.get("spindle_load_pct", "")) or 0.0,
            spindle_temp_c=float(r["spindle_temp_c"]),
            vibration_rms_mm_s=float(r["vibration_rms_mm_s"]),
            warning_count=int(number(r.get("warning_count", "")) or 0),
        )
        for r in rows(data, needed, "readings")
    )


def events(data: bytes) -> tuple[MachineEvent, ...]:
    needed = ("event_id", "machine_id", "started_at", "event_type")
    return tuple(
        MachineEvent(
            event_id=r["event_id"],
            machine_id=r["machine_id"],
            started_at=datetime.fromisoformat(r["started_at"]),
            ended_at=datetime.fromisoformat(r.get("ended_at") or r["started_at"]),
            event_type=r["event_type"],
            cause_code=r.get("cause_code", ""),
        )
        for r in rows(data, needed, "events")
    )


def availability(data: bytes) -> dict[str, bool]:
    return {
        r["machine_id"]: r["available"].lower() in ("yes", "true", "1", "да")
        for r in rows(data, ("machine_id", "available"), "availability")
    }
