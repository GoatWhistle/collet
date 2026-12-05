from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.controller.reason_schema import ReasonSchema
from app.controller.runs.audit_schema import DirectiveSchema
from app.usecase.dialog import DialogTurn
from app.usecase.dto import StoredMessage


class MessageRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class DecisionAnswerRequest(BaseModel):
    decision_id: str = Field(min_length=1, max_length=200)
    option_id: str = Field(min_length=1, max_length=200)


class OutcomeTextSchema(BaseModel):
    text: str
    status: Literal["applied", "rejected", "unused"]
    reason: ReasonSchema


class ChangeSchema(BaseModel):
    operation_id: str
    before: str | None
    after: str | None
    change: str


class MessagePayloadSchema(BaseModel):
    interpreter: str | None = None
    directives: list[DirectiveSchema] = []
    outcomes: list[OutcomeTextSchema] = []
    changes: list[ChangeSchema] = []
    issues: list[str] = []
    suggestions: list[str] = []
    result_run_id: str | None = None
    decision_id: str | None = None
    option_id: str | None = None


class MessageSchema(BaseModel):
    message_id: str
    run_id: str
    created_at: datetime
    role: Literal["engineer", "agent"]
    body: str
    payload: MessagePayloadSchema

    @classmethod
    def of(cls, message: StoredMessage) -> "MessageSchema":
        return cls(
            message_id=message.message_id,
            run_id=message.run_id,
            created_at=message.created_at,
            role="agent" if message.role == "agent" else "engineer",
            body=message.body,
            payload=MessagePayloadSchema.model_validate(message.payload),
        )


class MessageListResponse(BaseModel):
    messages: list[MessageSchema]


class DialogTurnResponse(BaseModel):
    run_id: str
    messages: list[MessageSchema]

    @classmethod
    def of(cls, turn: DialogTurn) -> "DialogTurnResponse":
        return cls(run_id=turn.run_id, messages=[MessageSchema.of(m) for m in turn.messages])
