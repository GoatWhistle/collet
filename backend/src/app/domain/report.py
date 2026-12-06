from dataclasses import dataclass
from datetime import datetime

from app.domain.audit import CheckResult, RepairEvent
from app.domain.decision import Decision
from app.domain.directive import DirectiveOutcome
from app.domain.element_match import ElementMatch
from app.domain.extras import ExtraFace
from app.domain.machining import TransitionPlan
from app.domain.part import PartTask, Requirement
from app.domain.question import Question
from app.domain.reasons import Reason
from app.domain.route import BlockedOperation, RouteStep
from app.domain.route_graph import OperationLink


@dataclass(frozen=True, slots=True, kw_only=True)
class NormUse:
    norm_id: str
    section: str
    text: str
    applies_to: str


@dataclass(frozen=True, slots=True, kw_only=True)
class GeometryReport:
    source_file: str
    entity_count: int
    size_mm: tuple[float, float, float]
    matches: tuple[ElementMatch, ...]
    extras: tuple[ExtraFace, ...]
    matcher: str = ""


@dataclass(frozen=True, slots=True, kw_only=True)
class MachineRisk:
    machine_id: str
    computed_at: datetime
    horizon_h: int
    probability: float
    level: str
    drivers: tuple[tuple[str, float], ...]
    last_reading_at: datetime | None
    used_readings: int


@dataclass(frozen=True, slots=True, kw_only=True)
class ForecastReport:
    model_version: str
    metric_name: str
    metric_value: float
    baseline_value: float
    test_period: str
    risks: tuple[MachineRisk, ...]
    hour_gaps: tuple[str, ...]
    notes: tuple[str, ...]
    day_ahead_pr_auc: float | None = None
    day_ahead_prevalence: float | None = None
    day_ahead_schedule_pr_auc: float | None = None
    day_ahead_precision: float | None = None
    day_ahead_recall: float | None = None
    day_ahead_false_alarm_rate: float | None = None
    day_ahead_failures_total: int | None = None
    day_ahead_failures_warned: int | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ControlRow:
    number: str
    element_id: str
    parameter: str
    requirement_id: str
    criterion: str
    instrument_id: str | None
    instrument: str
    conclusion: str


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationCard:
    number: str
    operation_id: str
    name: str
    machine_id: str
    setup: str
    transitions: tuple[TransitionPlan, ...]
    controls: tuple[ControlRow, ...]
    sketch: str | None


@dataclass(frozen=True, slots=True, kw_only=True)
class AgentStep:
    agent: str
    iteration: int
    duration_ms: int
    metrics: tuple[tuple[str, str], ...]
    consumed: tuple[str, ...]
    handoff: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class TraceLink:
    stage: str
    source: str
    value: str
    element_id: str = ""
    detail: Reason | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class RunReport:
    run_id: str
    parent_run_id: str | None
    created_at: datetime
    status: str
    mode: str
    task: PartTask
    requirements: tuple[Requirement, ...]
    availability: tuple[tuple[str, bool, bool], ...]
    load: tuple[tuple[str, float, bool], ...] = ()
    agents: tuple[AgentStep, ...]
    norms: tuple[NormUse, ...]
    geometry: GeometryReport
    forecast: ForecastReport
    steps: tuple[RouteStep, ...]
    blocked: tuple[BlockedOperation, ...]
    cards: tuple[OperationCard, ...]
    control: OperationCard | None
    questions: tuple[Question, ...]
    trace: tuple[TraceLink, ...]
    checks: tuple[CheckResult, ...]
    repairs: tuple[RepairEvent, ...]
    directives: tuple[DirectiveOutcome, ...]
    decisions: tuple[Decision, ...]
    links: tuple[OperationLink, ...] = ()
