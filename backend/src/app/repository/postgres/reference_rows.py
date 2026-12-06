from psycopg.rows import DictRow

from app.domain.reference import CuttingMode, FeatureRule, Machine, Operation, Resource, Transition


def machine_row(r: DictRow) -> Machine:
    return Machine(
        machine_id=r["machine_id"],
        model=r["model"],
        equipment_type=r["equipment_type"],
        cnc_type=r["cnc_type"],
        available=r["available"],
        operation_ids=tuple(r["operation_ids"]),
        capacity_mm=(r["capacity_x_mm"], r["capacity_y_mm"], r["capacity_z_mm"]),
        tool_slots=r["tool_slots"],
        max_spindle_rpm=r["max_spindle_rpm"],
        max_feed_mm_min=r["max_feed_mm_min"],
        positioning_limit_mm=r["positioning_limit_mm"],
        constraints=r["constraints"],
        load_pct=r["load_pct"],
    )


def operation_row(r: DictRow) -> Operation:
    return Operation(
        operation_id=r["operation_id"],
        name=r["name"],
        method=r["method"],
        machine_ids=tuple(r["machine_ids"]),
        transition_ids=tuple(r["transition_ids"]),
        control=r["control"],
        measurement_ids=tuple(r["measurement_ids"]),
        setup_min=r["setup_min"],
        piece_min=r["piece_min"],
        note=r["note"],
    )


def transition_row(r: DictRow) -> Transition:
    return Transition(
        transition_id=r["transition_id"],
        operation_id=r["operation_id"],
        action=r["action"],
        tool_id=r["tool_id"],
        fixture_ids=tuple(r["fixture_ids"]),
        cutting_mode_id=r["cutting_mode_id"],
    )


def resource_row(r: DictRow) -> Resource:
    return Resource(
        resource_id=r["resource_id"],
        category=r["category"],
        description=r["description"],
        diameter_mm=r["diameter_mm"],
        work_length_mm=r["work_length_mm"],
        machine_ids=tuple(r["machine_ids"]),
        note=r["note"],
    )


def mode_row(r: DictRow) -> CuttingMode:
    depth = (r["depth_min"], r["depth_max"]) if r["depth_min"] is not None else None
    return CuttingMode(
        cutting_mode_id=r["cutting_mode_id"],
        material=r["material"],
        tool_id=r["tool_id"],
        machine_ids=tuple(r["machine_ids"]),
        rpm=(r["rpm_min"], r["rpm_max"]),
        feed=(r["feed_min"], r["feed_max"]),
        depth=depth,
        note=r["note"],
    )


def rule_row(r: DictRow) -> FeatureRule:
    return FeatureRule(
        rule_id=r["rule_id"],
        feature_type=r["feature_type"],
        precision_only=r["precision_only"],
        operation_ids=tuple(r["operation_ids"]),
        rationale=r["rationale"],
    )
