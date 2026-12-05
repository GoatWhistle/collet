from dataclasses import dataclass
from enum import StrEnum

from app.domain.cards import RejectedStep
from app.domain.needs import ElementPlan
from app.domain.precedence import Ordering
from app.domain.reasons import Reason
from app.domain.report import OperationCard
from app.domain.route import Route


class Severity(StrEnum):
    ERROR = "error"
    WARNING = "warning"


class Repair(StrEnum):
    NOGOOD = "nogood"
    RESTORE = "restore_operation"
    BLOCK = "block_operation"
    NEXT_CHAIN = "next_chain"
    DROP_ORDER = "drop_order"
    NONE = "none"


@dataclass(frozen=True, slots=True, kw_only=True)
class Finding:
    check: str
    severity: Severity
    repair: Repair
    detail: Reason
    operation_id: str | None = None
    machine_id: str | None = None
    element_id: str | None = None
    other_operation_id: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class Draft:
    ordering: Ordering
    route: Route
    cards: tuple[OperationCard, ...]
    rejected: tuple[RejectedStep, ...]
    plans: tuple[ElementPlan, ...]
    chain_choice: dict[str, int]
    skipped: frozenset[str]
    excluded: frozenset[str]
