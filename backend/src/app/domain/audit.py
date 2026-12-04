from dataclasses import dataclass


@dataclass(frozen=True, slots=True, kw_only=True)
class RepairEvent:
    iteration: int
    check: str
    problem: str
    action: str
    operation_id: str | None
    machine_id: str | None
    element_id: str | None


@dataclass(frozen=True, slots=True, kw_only=True)
class CheckResult:
    check: str
    status: str
    detail: str
