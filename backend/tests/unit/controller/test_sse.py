import asyncio
import json
from collections.abc import AsyncIterator

import pytest

from app.controller.chat.sse import PING, encode, event_stream
from app.domain.chat import StepStatus, StepUpdate, TextDelta
from app.usecase.chat import ReplyFailed, ReplyFinished, ReplyOutput, ReplyStarted


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.parametrize(
    ("output", "event", "data"),
    [
        (ReplyStarted("id", "demo"), "start", {"message_id": "id", "model": "demo"}),
        (
            StepUpdate("1", "search", StepStatus.RUNNING),
            "step",
            {"id": "1", "name": "search", "status": "running"},
        ),
        (TextDelta("привет\n"), "delta", {"text": "привет\n"}),
        (ReplyFinished("all"), "done", {"text": "all"}),
        (ReplyFailed("model_failure"), "error", {"code": "model_failure"}),
    ],
)
def test_encode_frames(output: ReplyOutput, event: str, data: dict[str, str]) -> None:
    frame = encode(output)

    assert frame.endswith("\n\n")
    head, body = frame.removesuffix("\n\n").split("\n")
    assert head == f"event: {event}"
    assert json.loads(body.removeprefix("data: ")) == data


@pytest.mark.anyio
async def test_silence_produces_heartbeat() -> None:
    async def slow() -> AsyncIterator[ReplyOutput]:
        yield ReplyStarted("id", "demo")
        await asyncio.sleep(0.05)
        yield ReplyFinished("")

    chunks = [chunk async for chunk in event_stream(slow(), heartbeat_s=0.01)]

    assert chunks[0].startswith("event: start")
    assert PING in chunks
    assert chunks[-1].startswith("event: done")


@pytest.mark.anyio
async def test_closing_stream_cancels_source() -> None:
    cancelled = asyncio.Event()

    async def endless() -> AsyncIterator[ReplyOutput]:
        yield ReplyStarted("id", "demo")
        try:
            await asyncio.sleep(10)
        except asyncio.CancelledError:
            cancelled.set()
            raise
        yield ReplyFinished("")

    stream = event_stream(endless(), heartbeat_s=10)
    assert (await anext(stream)).startswith("event: start")
    pending = asyncio.ensure_future(anext(stream))
    await asyncio.sleep(0.01)
    pending.cancel()

    with pytest.raises(asyncio.CancelledError):
        await pending
    assert cancelled.is_set()
