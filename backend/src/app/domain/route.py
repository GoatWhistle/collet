from dataclasses import dataclass

from app.domain.reasons import Reason


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationNeed:
    operation_id: str
    element_ids: tuple[str, ...]
    rule_ids: tuple[str, ...]
    reason: str
    tolerance_mm: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class Candidate:
    machine_id: str
    eligible: bool
    risk: float | None
    rejected_because: Reason | None
    cost_delta: float | None = None
    load_pct: float = 0.0


@dataclass(frozen=True, slots=True, kw_only=True)
class RouteStep:
    number: str
    operation_id: str
    name: str
    kind: str
    machine_id: str
    workplace: str
    element_ids: tuple[str, ...]
    setup_min: float
    piece_min: float
    candidates: tuple[Candidate, ...]
    reason: Reason


@dataclass(frozen=True, slots=True, kw_only=True)
class BlockedOperation:
    operation_id: str
    name: str
    element_ids: tuple[str, ...]
    reason: Reason


@dataclass(frozen=True, slots=True, kw_only=True)
class Route:
    steps: tuple[RouteStep, ...]
    blocked: tuple[BlockedOperation, ...]
