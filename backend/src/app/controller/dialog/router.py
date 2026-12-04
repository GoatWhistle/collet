from typing import Annotated

from fastapi import APIRouter, Depends

from app.controller import state
from app.controller.dialog.schemas import (
    DecisionAnswerRequest,
    DialogTurnResponse,
    MessageListResponse,
    MessageRequest,
    MessageSchema,
)
from app.controller.errors import ErrorResponse
from app.usecase.dialog import PlanDialog

ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}

router = APIRouter(tags=["dialog"])


@router.get("/runs/{run_id}/messages", response_model=MessageListResponse, responses=ERRORS)
async def list_messages(
    run_id: str, dialog: Annotated[PlanDialog, Depends(state.dialog)]
) -> MessageListResponse:
    return MessageListResponse(messages=[MessageSchema.of(m) for m in await dialog.thread(run_id)])


@router.post(
    "/runs/{run_id}/messages", response_model=DialogTurnResponse, status_code=201, responses=ERRORS
)
async def send_message(
    run_id: str, body: MessageRequest, dialog: Annotated[PlanDialog, Depends(state.dialog)]
) -> DialogTurnResponse:
    return DialogTurnResponse.of(await dialog.send(run_id, body.text))


@router.post("/runs/{run_id}/decisions", response_model=DialogTurnResponse, responses=ERRORS)
async def answer_decision(
    run_id: str, body: DecisionAnswerRequest, dialog: Annotated[PlanDialog, Depends(state.dialog)]
) -> DialogTurnResponse:
    return DialogTurnResponse.of(await dialog.answer(run_id, body.decision_id, body.option_id))
