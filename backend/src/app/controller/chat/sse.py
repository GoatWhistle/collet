import asyncio
import json
from collections.abc import AsyncIterator
from contextlib import suppress

from app.domain.chat import StepUpdate, TextDelta
from app.usecase.chat import ReplyFailed, ReplyFinished, ReplyOutput, ReplyStarted

HEARTBEAT_S = 15.0
PING = ": ping\n\n"


def frame(event: str, payload: dict[str, str]) -> str:
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def encode(output: ReplyOutput) -> str:
    match output:
        case ReplyStarted(message_id, model):
            return frame("start", {"message_id": message_id, "model": model})
        case StepUpdate(step_id, name, status):
            return frame("step", {"id": step_id, "name": name, "status": status.value})
        case TextDelta(text):
            return frame("delta", {"text": text})
        case ReplyFinished(text):
            return frame("done", {"text": text})
        case ReplyFailed(code):
            return frame("error", {"code": code})


async def event_stream(
    outputs: AsyncIterator[ReplyOutput], heartbeat_s: float = HEARTBEAT_S
) -> AsyncIterator[str]:
    queue: asyncio.Queue[str | None] = asyncio.Queue()

    async def pump() -> None:
        try:
            async for output in outputs:
                queue.put_nowait(encode(output))
        finally:
            queue.put_nowait(None)

    task = asyncio.create_task(pump())
    try:
        while True:
            try:
                chunk = await asyncio.wait_for(queue.get(), heartbeat_s)
            except TimeoutError:
                yield PING
                continue
            if chunk is None:
                await task
                return
            yield chunk
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task
