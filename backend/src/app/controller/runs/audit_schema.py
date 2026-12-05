from typing import Literal

from pydantic import BaseModel

from app.controller.reason_schema import ReasonSchema


class CheckResultSchema(BaseModel):
    check: str
    status: Literal["passed", "repaired", "warning", "failed"]
    details: list[ReasonSchema] = []


class RepairEventSchema(BaseModel):
    iteration: int
    check: str
    problem: ReasonSchema
    action: ReasonSchema
    operation_id: str | None
    machine_id: str | None
    element_id: str | None


class DirectiveSchema(BaseModel):
    kind: str
    operation_id: str | None
    machine_id: str | None
    element_id: str | None
    other_operation_id: str | None
    value: str | None
    origin: str
    note: str


class DirectiveOutcomeSchema(BaseModel):
    directive: DirectiveSchema
    status: Literal["applied", "rejected", "unused"]
    reason: ReasonSchema


class DecisionOptionSchema(BaseModel):
    option_id: str
    label: str
    directives: list[DirectiveSchema]
    recommended: bool


class DecisionSchema(BaseModel):
    decision_id: str
    topic: str
    stage: str
    question: str
    options: list[DecisionOptionSchema]
    blocking: bool = True
    chosen: str | None
    chosen_by: Literal["engineer", "default"] | None
