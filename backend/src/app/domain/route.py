import re
from dataclasses import dataclass

TRANSPORT_OPERATION = "OP15"
CONTROL_OPERATION = "OP80"
DEBURR_OPERATION = "OP75"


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
    rejected_because: str | None
    cost_delta: float | None = None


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
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class BlockedOperation:
    operation_id: str
    name: str
    element_ids: tuple[str, ...]
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Route:
    steps: tuple[RouteStep, ...]
    blocked: tuple[BlockedOperation, ...]


def operation_order(operation_id: str) -> int:
    digits = re.sub(r"\D", "", operation_id)
    return int(digits) if digits else 999
