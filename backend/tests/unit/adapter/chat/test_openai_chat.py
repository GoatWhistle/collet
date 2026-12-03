import json

import httpx
import pytest

from app.adapter.chat.openai_chat import OpenAIChatModel
from app.domain.chat import ChatTurn, Conversation, Role, TextDelta
from app.domain.errors import ModelFailure

CONVERSATION = Conversation(
    turns=(
        ChatTurn(Role.USER, "Hi"),
        ChatTurn(Role.ASSISTANT, "Hello"),
        ChatTurn(Role.USER, "Count"),
    ),
    system="Be brief",
)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


def sse(*chunks: object) -> bytes:
    lines = [f"data: {json.dumps(chunk)}\n\n" for chunk in chunks]
    return "".join(lines).encode()


def delta(text: str | None) -> dict[str, object]:
    return {"choices": [{"index": 0, "delta": {"content": text}}]}


def model_returning(
    response: httpx.Response | Exception, seen: list[httpx.Request] | None = None
) -> OpenAIChatModel:
    def handle(request: httpx.Request) -> httpx.Response:
        if seen is not None:
            seen.append(request)
        if isinstance(response, Exception):
            raise response
        return response

    return OpenAIChatModel(
        base_url="http://llm.test/v1",
        api_key="secret",
        model="tiny",
        transport=httpx.MockTransport(handle),
    )


async def collect(model: OpenAIChatModel) -> list[TextDelta]:
    return [event async for event in model.stream(CONVERSATION) if isinstance(event, TextDelta)]


@pytest.mark.anyio
async def test_streams_deltas_until_done() -> None:
    seen: list[httpx.Request] = []
    body = (
        b": keep-alive\n\n"
        + sse({"choices": [{"delta": {"role": "assistant"}}]}, delta("One"), delta(None))
        + sse(delta(", two"), {"choices": []})
        + b"data: [DONE]\n\n"
        + sse(delta("ignored"))
    )
    model = model_returning(httpx.Response(200, content=body), seen)

    events = await collect(model)
    await model.aclose()

    assert events == [TextDelta("One"), TextDelta(", two")]
    [request] = seen
    assert str(request.url) == "http://llm.test/v1/chat/completions"
    assert request.headers["Authorization"] == "Bearer secret"
    assert json.loads(request.content) == {
        "model": "tiny",
        "stream": True,
        "messages": [
            {"role": "system", "content": "Be brief"},
            {"role": "user", "content": "Hi"},
            {"role": "assistant", "content": "Hello"},
            {"role": "user", "content": "Count"},
        ],
    }
    assert model.name == "tiny"


@pytest.mark.anyio
async def test_local_server_without_key() -> None:
    seen: list[httpx.Request] = []

    def handle(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, content=b"data: [DONE]\n\n")

    model = OpenAIChatModel(
        base_url="http://ollama:11434/v1", transport=httpx.MockTransport(handle)
    )

    assert await collect(model) == []
    assert "Authorization" not in seen[0].headers


@pytest.mark.anyio
@pytest.mark.parametrize(
    "outcome",
    [
        httpx.Response(500, text="upstream exploded"),
        httpx.Response(401, json={"error": "bad key"}),
        httpx.Response(200, content=b"data: {not json\n\n"),
        httpx.Response(200, content=b"data: [1, 2]\n\n"),
        httpx.Response(200, content=sse({"error": {"message": "overloaded"}})),
        httpx.Response(200, content=sse({"choices": [{"delta": {"content": 5}}]})),
        httpx.Response(200, content=sse({"object": "chunk"})),
        httpx.ConnectError("connection refused"),
        httpx.ReadTimeout("timed out"),
    ],
    ids=[
        "http-500",
        "http-401",
        "malformed-json",
        "not-object",
        "error-chunk",
        "content-not-text",
        "no-choices",
        "connect-error",
        "timeout",
    ],
)
async def test_failures_become_model_failure(outcome: httpx.Response | Exception) -> None:
    with pytest.raises(ModelFailure):
        await collect(model_returning(outcome))
