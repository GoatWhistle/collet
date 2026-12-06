from dataclasses import dataclass, field
from datetime import datetime

from app.domain.briefing import Briefing
from app.domain.directive import Directive
from app.domain.forecast import LogisticModel
from app.domain.reference import MachineEvent, Reading

type JsonValue = str | int | float | bool | None | list["JsonValue"] | dict[str, "JsonValue"]
type JsonObject = dict[str, JsonValue]


@dataclass(frozen=True, slots=True, kw_only=True)
class CaseFile:
    name: str
    data: bytes


@dataclass(frozen=True, slots=True, kw_only=True)
class ReferenceFiles:
    machines: bytes
    operations: bytes
    transitions: bytes
    resources: bytes
    modes: bytes
    norms: bytes
    feature_rules: bytes
    readings: bytes
    events: bytes


@dataclass(frozen=True, slots=True, kw_only=True)
class DayAheadFold:
    test_from: str
    test_size: int
    test_positive: int
    pr_auc: float
    roc_auc: float
    threshold: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class DayAheadMetrics:
    lead_h: int
    span_h: int
    pr_auc: float
    roc_auc: float
    prevalence: float
    permutation_p95: float
    schedule_pr_auc: float
    schedule_roc_auc: float
    test_size: int
    test_positive: int
    folds: tuple[DayAheadFold, ...]
    precision: float | None = None
    recall: float | None = None
    false_alarm_rate: float | None = None
    failures_total: int | None = None
    failures_warned: int | None = None
    median_lead_h: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelMetrics:
    metric_name: str
    metric_value: float
    roc_auc: float
    baseline_value: float
    precision_at_threshold: float
    recall_at_threshold: float
    threshold: float
    train_size: int
    train_positive: int
    test_size: int
    test_positive: int
    train_period: str
    test_period: str
    day_ahead: DayAheadMetrics | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class TrainedModel:
    model: LogisticModel
    metrics: ModelMetrics
    test_points: tuple[tuple[str, datetime, float, int], ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StoredModel:
    version: str
    trained_at: datetime
    model: LogisticModel
    metrics: ModelMetrics
    test_points: tuple[tuple[str, datetime, float, int], ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class MachineHistory:
    readings: tuple[Reading, ...]
    events: tuple[MachineEvent, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class RunInputs:
    source: str
    step_name: str
    step_text: str
    requirements: bytes
    task: bytes
    readings: bytes | None
    availability: dict[str, bool]
    load: dict[str, float] = field(default_factory=dict)
    directives: tuple[Directive, ...] = ()
    mode: str = "auto"
    stored_part_id: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class DocumentFile:
    kind: str
    filename: str
    media_type: str
    content: bytes


@dataclass(frozen=True, slots=True, kw_only=True)
class RunRecord:
    run_id: str
    parent_run_id: str | None
    created_at: datetime
    part_id: str
    inputs: RunInputs
    report: JsonObject
    status: str = "completed"


@dataclass(frozen=True, slots=True, kw_only=True)
class RunSummary:
    run_id: str
    parent_run_id: str | None
    created_at: datetime
    part_id: str
    source: str
    step_count: int
    blocked_count: int
    question_count: int
    status: str = "completed"
    stored_part_id: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class PartSummary:
    part_id: str
    designation: str
    name: str | None
    material: str | None
    source: str
    created_at: datetime
    step_name: str
    has_task: bool
    size_mm: tuple[float, float, float] | None
    element_count: int
    run_count: int


@dataclass(frozen=True, slots=True, kw_only=True)
class PartFiles:
    part_id: str
    source: str
    step_name: str
    step_text: str
    requirements: bytes
    task: bytes | None


@dataclass(frozen=True, slots=True, kw_only=True)
class NewPart:
    files: PartFiles
    designation: str
    name: str | None
    material: str | None
    created_at: datetime
    size_mm: tuple[float, float, float]
    element_count: int


@dataclass(frozen=True, slots=True, kw_only=True)
class DocumentInfo:
    kind: str
    filename: str
    media_type: str
    size_bytes: int


@dataclass(frozen=True, slots=True, kw_only=True)
class StoredBriefing:
    run_id: str
    created_at: datetime
    model: str
    briefing: Briefing


@dataclass(frozen=True, slots=True, kw_only=True)
class StoredMessage:
    message_id: str
    thread_id: str
    run_id: str
    created_at: datetime
    role: str
    body: str
    payload: JsonObject
