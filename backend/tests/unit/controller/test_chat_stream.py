import json
from typing import Any

from fastapi.testclient import TestClient

from app.adapter.chat.demo import DemoChatModel
from app.adapter.log.stdlib import StdlibLogger
from app.controller.chat.router import stream_reply
from app.main import create_app
from app.settings import Settings
from app.usecase.chat import StreamReply


def parse_frames(body: str) -> list[tuple[str, dict[str, Any]]]:
    frames = []
    for block in body.split("\n\n"):
        if not block or block.startswith(":"):
            continue
        lines = dict(line.split(": ", 1) for line in block.split("\n"))
        frames.append((lines["event"], json.loads(lines["data"])))
    return frames


def client() -> TestClient:
    app = create_app(Settings())
    use_case = StreamReply(DemoChatModel(delay_s=0), StdlibLogger("test"))
    app.dependency_overrides[stream_reply] = lambda: use_case
    return TestClient(app)


def test_demo_reply_streams_sse_frames() -> None:
    with client() as http:
        response = http.post(
            "/api/v1/chat/stream",
            json={"messages": [{"role": "user", "content": "нарисуй график"}]},
        )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert response.headers["cache-control"] == "no-cache"
    assert response.headers["x-accel-buffering"] == "no"
    frames = parse_frames(response.text)
    names = [name for name, _ in frames]
    assert names[0] == "start"
    assert names[-1] == "done"
    assert "step" in names
    assert frames[0][1]["model"] == "demo"
    assert len(frames[0][1]["message_id"]) == 36
    deltas = "".join(data["text"] for name, data in frames if name == "delta")
    assert frames[-1][1]["text"] == deltas
    assert "```chart" in deltas
    assert deltas.startswith("За 10 шагов")


def test_language_selects_reply_language() -> None:
    with client() as http:
        response = http.post(
            "/api/v1/chat/stream",
            json={"messages": [{"role": "user", "content": "hello"}], "language": "en"},
        )

    assert parse_frames(response.text)[-1][1]["text"].startswith("This is the offline demo")


def test_default_wiring_uses_demo_model() -> None:
    with TestClient(create_app(Settings())) as http:
        response = http.post(
            "/api/v1/chat/stream", json={"messages": [{"role": "user", "content": "hi"}]}
        )

    assert parse_frames(response.text)[0][1]["model"] == "demo"


def test_invalid_requests_fail_before_streaming() -> None:
    cases = [
        ({"messages": []}, "validation_error"),
        ({"messages": [{"role": "user", "content": ""}]}, "validation_error"),
        ({"messages": [{"role": "system", "content": "x"}]}, "validation_error"),
        ({"messages": [{"role": "user", "content": "x" * 8001}]}, "validation_error"),
        ({"messages": [{"role": "user", "content": "x"}] * 51}, "validation_error"),
        ({"messages": [{"role": "user", "content": "x"}], "language": "de"}, "validation_error"),
        ({"messages": [{"role": "assistant", "content": "x"}]}, "invalid_conversation"),
        ({"messages": [{"role": "user", "content": "   "}]}, "invalid_conversation"),
    ]
    with client() as http:
        for body, code in cases:
            response = http.post("/api/v1/chat/stream", json=body)

            assert response.status_code == 422, body
            assert response.json()["code"] == code


def test_openapi_lists_chat_and_speech() -> None:
    with client() as http:
        paths = http.get("/openapi.json").json()["paths"]

    assert {"/api/v1/chat/stream", "/api/v1/speech", "/api/v1/audio/transcriptions"} <= set(paths)
