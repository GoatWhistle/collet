from dataclasses import dataclass

from app.domain.reasons import Reason


@dataclass(frozen=True, slots=True, kw_only=True)
class RepairEvent:
    iteration: int
    check: str
    problem: Reason
    action: Reason
    operation_id: str | None
    machine_id: str | None
    element_id: str | None


@dataclass(frozen=True, slots=True, kw_only=True)
class CheckResult:
    check: str
    status: str
    details: tuple[Reason, ...]
