import re
from dataclasses import dataclass
from datetime import datetime

EQUIPMENT_ID = re.compile(r"[A-Za-z0-9_-]{1,16}")


def is_equipment_id(value: str) -> bool:
    return EQUIPMENT_ID.fullmatch(value) is not None


@dataclass(frozen=True, slots=True, kw_only=True)
class Machine:
    machine_id: str
    model: str
    equipment_type: str
    cnc_type: str
    available: bool
    operation_ids: tuple[str, ...]
    capacity_mm: tuple[float, float, float]
    tool_slots: int
    max_spindle_rpm: float | None
    max_feed_mm_min: float | None
    positioning_limit_mm: float | None
    constraints: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Operation:
    operation_id: str
    name: str
    method: str
    machine_ids: tuple[str, ...]
    transition_ids: tuple[str, ...]
    control: str
    measurement_ids: tuple[str, ...]
    setup_min: float
    piece_min: float
    note: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Transition:
    transition_id: str
    operation_id: str
    action: str
    tool_id: str | None
    fixture_ids: tuple[str, ...]
    cutting_mode_id: str | None


@dataclass(frozen=True, slots=True, kw_only=True)
class Resource:
    resource_id: str
    category: str
    description: str
    diameter_mm: float | None
    work_length_mm: float | None
    machine_ids: tuple[str, ...]
    note: str


@dataclass(frozen=True, slots=True, kw_only=True)
class CuttingMode:
    cutting_mode_id: str
    material: str
    tool_id: str
    machine_ids: tuple[str, ...]
    rpm: tuple[float, float]
    feed: tuple[float, float]
    depth: tuple[float, float] | None
    note: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Norm:
    norm_id: str
    section: str
    text: str


@dataclass(frozen=True, slots=True, kw_only=True)
class FeatureRule:
    rule_id: str
    feature_type: str
    precision_only: bool
    operation_ids: tuple[str, ...]
    rationale: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Reading:
    machine_id: str
    taken_at: datetime
    state: str
    operating_hours: float
    spindle_load_pct: float
    spindle_temp_c: float
    vibration_rms_mm_s: float
    warning_count: int


@dataclass(frozen=True, slots=True, kw_only=True)
class MachineEvent:
    event_id: str
    machine_id: str
    started_at: datetime
    ended_at: datetime
    event_type: str
    cause_code: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Catalog:
    machines: tuple[Machine, ...]
    operations: tuple[Operation, ...]
    transitions: tuple[Transition, ...]
    resources: tuple[Resource, ...]
    modes: tuple[CuttingMode, ...]
    norms: tuple[Norm, ...]
    rules: tuple[FeatureRule, ...]

    def machine(self, machine_id: str) -> Machine | None:
        return next((m for m in self.machines if m.machine_id == machine_id), None)

    def operation(self, operation_id: str) -> Operation | None:
        return next((o for o in self.operations if o.operation_id == operation_id), None)

    def resource(self, resource_id: str) -> Resource | None:
        return next((r for r in self.resources if r.resource_id == resource_id), None)

    def mode(self, mode_id: str) -> CuttingMode | None:
        return next((m for m in self.modes if m.cutting_mode_id == mode_id), None)

    def transitions_of(self, operation: Operation) -> tuple[Transition, ...]:
        by_id = {t.transition_id: t for t in self.transitions}
        return tuple(by_id[t] for t in operation.transition_ids if t in by_id)

    def with_availability(self, overrides: dict[str, bool]) -> "Catalog":
        machines = tuple(
            _with_available(m, overrides[m.machine_id]) if m.machine_id in overrides else m
            for m in self.machines
        )
        return Catalog(
            machines=machines,
            operations=self.operations,
            transitions=self.transitions,
            resources=self.resources,
            modes=self.modes,
            norms=self.norms,
            rules=self.rules,
        )


def _with_available(machine: Machine, available: bool) -> Machine:
    return Machine(
        machine_id=machine.machine_id,
        model=machine.model,
        equipment_type=machine.equipment_type,
        cnc_type=machine.cnc_type,
        available=available,
        operation_ids=machine.operation_ids,
        capacity_mm=machine.capacity_mm,
        tool_slots=machine.tool_slots,
        max_spindle_rpm=machine.max_spindle_rpm,
        max_feed_mm_min=machine.max_feed_mm_min,
        positioning_limit_mm=machine.positioning_limit_mm,
        constraints=machine.constraints,
    )
