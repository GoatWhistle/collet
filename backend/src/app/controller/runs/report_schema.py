from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.controller.reason_schema import ReasonSchema
from app.controller.runs.audit_schema import (
    CheckResultSchema,
    DecisionSchema,
    DirectiveOutcomeSchema,
    RepairEventSchema,
)


class TaskSchema(BaseModel):
    part_id: str
    name: str
    material: str
    blank_mm: tuple[float, float, float]
    part_mm: tuple[float, float, float]
    batch: int
    elements: str
    forecast_at: datetime
    horizon_h: int


class RequirementSchema(BaseModel):
    requirement_id: str
    part_id: str
    element_id: str
    feature_type: str
    locator: str
    x_mm: float | None
    y_mm: float | None
    z_mm: float | None
    parameter: str
    nominal: float
    lower_deviation: float | None
    upper_deviation: float | None
    unit: str
    reference_bases: list[str]
    measurement_id: str | None
    note: str
    designation: str | None


class AgentStepSchema(BaseModel):
    agent: str
    iteration: int
    duration_ms: int
    metrics: list[tuple[str, str]]
    consumed: list[str]
    handoff: list[str]


class NormUseSchema(BaseModel):
    norm_id: str
    section: str
    text: str
    applies_to: str


class ElementMatchSchema(BaseModel):
    element_id: str
    feature_type: str
    status: str
    face_ids: list[str]
    side: str
    depth_mm: float | None
    measured: list[tuple[str, float]]
    evidence: str
    strategy: str = ""
    reason: str = ""


class ExtraFaceSchema(BaseModel):
    face_id: str
    kind: str
    explained_by: str | None
    detail: str
    decision: str = ""


class GeometryReportSchema(BaseModel):
    source_file: str
    entity_count: int
    size_mm: tuple[float, float, float]
    matches: list[ElementMatchSchema]
    extras: list[ExtraFaceSchema]
    matcher: str = ""


class MachineRiskSchema(BaseModel):
    machine_id: str
    computed_at: datetime
    horizon_h: int
    probability: float
    level: str
    drivers: list[tuple[str, float]]
    last_reading_at: datetime | None
    used_readings: int


class ForecastReportSchema(BaseModel):
    model_version: str
    metric_name: str
    metric_value: float
    baseline_value: float
    test_period: str
    day_ahead_pr_auc: float | None = None
    day_ahead_prevalence: float | None = None
    day_ahead_schedule_pr_auc: float | None = None
    day_ahead_precision: float | None = None
    day_ahead_recall: float | None = None
    day_ahead_false_alarm_rate: float | None = None
    day_ahead_failures_total: int | None = None
    day_ahead_failures_warned: int | None = None
    risks: list[MachineRiskSchema]
    hour_gaps: list[str]
    notes: list[str]


class CandidateSchema(BaseModel):
    machine_id: str
    eligible: bool
    risk: float | None
    rejected_because: ReasonSchema | None
    cost_delta: float | None = None
    load_pct: float = 0.0


class RouteStepSchema(BaseModel):
    number: str
    operation_id: str
    name: str
    kind: str
    machine_id: str
    workplace: str
    element_ids: list[str]
    setup_min: float
    piece_min: float
    candidates: list[CandidateSchema]
    reason: ReasonSchema


class BlockedOperationSchema(BaseModel):
    operation_id: str
    name: str
    element_ids: list[str]
    reason: ReasonSchema


class ResourceSchema(BaseModel):
    resource_id: str
    category: str
    description: str
    diameter_mm: float | None
    work_length_mm: float | None
    machine_ids: list[str]
    note: str


class ModeSchema(BaseModel):
    mode_id: str
    rpm: float
    feed: float
    depth: float | None
    passes: int
    rpm_range: tuple[float, float]
    feed_range: tuple[float, float]
    depth_range: tuple[float, float] | None
    limited_by_machine: bool


class TransitionPlanSchema(BaseModel):
    number: str
    transition_id: str
    action: str
    tool: ResourceSchema | None
    holder: ResourceSchema | None
    workholding: list[ResourceSchema] = Field(validation_alias="fixtures")
    mode: ModeSchema | None
    checks: list[ReasonSchema]


class ControlRowSchema(BaseModel):
    number: str
    element_id: str
    parameter: str
    requirement_id: str
    criterion: str
    instrument_id: str | None
    instrument: str
    conclusion: str


class OperationCardSchema(BaseModel):
    number: str
    operation_id: str
    name: str
    machine_id: str
    setup: str
    transitions: list[TransitionPlanSchema]
    controls: list[ControlRowSchema]
    sketch: str | None


class QuestionSchema(BaseModel):
    topic: str
    operation_id: str | None
    text: str


class TraceLinkSchema(BaseModel):
    stage: str
    source: str
    value: str
    element_id: str = ""
    detail: ReasonSchema | None = None


class RuleRefSchema(BaseModel):
    kind: Literal["rule", "norm", "operation", "part", "engineer", "other"]
    rule_id: str
    title: str
    text: str
    table: str


class OperationLinkSchema(BaseModel):
    before: str
    after: str
    kind: Literal["requires", "order"]
    datum: bool
    reason: str
    rule: RuleRefSchema


class RunReportSchema(BaseModel):
    run_id: str
    parent_run_id: str | None
    created_at: datetime
    status: Literal["completed", "awaiting_decision"] = "completed"
    mode: Literal["auto", "interactive"] = "auto"
    task: TaskSchema
    requirements: list[RequirementSchema]
    availability: list[tuple[str, bool, bool]]
    load: list[tuple[str, float, bool]] = Field(default_factory=list)
    agents: list[AgentStepSchema]
    norms: list[NormUseSchema]
    geometry: GeometryReportSchema
    forecast: ForecastReportSchema
    steps: list[RouteStepSchema]
    blocked: list[BlockedOperationSchema]
    cards: list[OperationCardSchema]
    control: OperationCardSchema | None
    questions: list[QuestionSchema]
    trace: list[TraceLinkSchema]
    checks: list[CheckResultSchema] = []
    repairs: list[RepairEventSchema] = []
    directives: list[DirectiveOutcomeSchema] = []
    decisions: list[DecisionSchema] = []
    links: list[OperationLinkSchema] = []
