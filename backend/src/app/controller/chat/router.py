from typing import Annotated

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse

from app.controller.chat.schema import ChatRequest
from app.controller.chat.sse import event_stream
from app.controller.errors import ErrorResponse
from app.domain.chat import ChatTurn, Language, Role
from app.usecase.chat import StreamReply

router = APIRouter(tags=["chat"])

SSE_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}


def stream_reply(request: Request) -> StreamReply:
    use_case: StreamReply = request.app.state.stream_reply
    return use_case


@router.post(
    "/chat/stream",
    response_class=StreamingResponse,
    responses={
        200: {"content": {"text/event-stream": {"schema": {"type": "string"}}}},
        422: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
)
async def chat_stream(
    body: ChatRequest, use_case: Annotated[StreamReply, Depends(stream_reply)]
) -> StreamingResponse:
    turns = [ChatTurn(role=Role(m.role), content=m.content) for m in body.messages]
    outputs = use_case(turns, Language(body.language))
    return StreamingResponse(
        event_stream(outputs), media_type="text/event-stream", headers=SSE_HEADERS
    )
