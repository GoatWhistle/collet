import httpx
import pytest

from app.adapter.speech.openai_transcriber import OpenAITranscriber
from app.domain.errors import InvalidAudio, SpeechNotDetected, SpeechUnavailable
from app.domain.speech import Transcript


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


def transcriber(
    response: httpx.Response | Exception,
    seen: list[httpx.Request] | None = None,
    api_key: str | None = None,
) -> OpenAITranscriber:
    def handle(request: httpx.Request) -> httpx.Response:
        if seen is not None:
            seen.append(request)
        if isinstance(response, Exception):
            raise response
        return response

    return OpenAITranscriber(
        base_url="http://speech.test/v1",
        model="multilingual_v2_rnnt",
        api_key=api_key,
        health_url="http://speech.test/health",
        transport=httpx.MockTransport(handle),
    )


@pytest.mark.anyio
async def test_posts_multipart_and_returns_stripped_text() -> None:
    seen: list[httpx.Request] = []
    recognizer = transcriber(httpx.Response(200, json={"text": " привет мир \n"}), seen, "key")

    transcript = await recognizer.transcribe(b"RIFFdata", "voice.wav", "ru")
    await recognizer.aclose()

    assert transcript == Transcript("привет мир")
    [request] = seen
    assert str(request.url) == "http://speech.test/v1/audio/transcriptions"
    assert request.headers["Authorization"] == "Bearer key"
    body = request.content
    assert b'name="model"\r\n\r\nmultilingual_v2_rnnt' in body
    assert b'name="language"\r\n\r\nru' in body
    assert b'name="file"; filename="voice.wav"' in body
    assert b"Content-Type: audio/x-wav" in body or b"Content-Type: audio/wav" in body
    assert b"RIFFdata" in body


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("outcome", "error"),
    [
        (httpx.Response(200, json={"text": "   "}), SpeechNotDetected),
        (httpx.Response(400, json={"error": {"message": "not wav"}}), InvalidAudio),
        (httpx.Response(413, json={"error": {"message": "too large"}}), InvalidAudio),
        (httpx.Response(401, json={"error": {"message": "bad key"}}), SpeechUnavailable),
        (httpx.Response(503, json={"error": {"message": "loading"}}), SpeechUnavailable),
        (httpx.Response(200, text="not json"), SpeechUnavailable),
        (httpx.Response(200, json={"words": []}), SpeechUnavailable),
        (httpx.ConnectError("refused"), SpeechUnavailable),
        (httpx.ReadTimeout("slow"), SpeechUnavailable),
    ],
    ids=[
        "empty-text",
        "bad-audio",
        "too-large",
        "unauthorized",
        "server-error",
        "not-json",
        "no-text",
        "connect-error",
        "timeout",
    ],
)
async def test_failures_map_to_speech_errors(
    outcome: httpx.Response | Exception, error: type[Exception]
) -> None:
    with pytest.raises(error):
        await transcriber(outcome).transcribe(b"RIFF", "a.wav", "ru")


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("outcome", "available"),
    [
        (httpx.Response(200, json={"status": "ready"}), True),
        (httpx.Response(503, json={"status": "starting"}), False),
        (httpx.ConnectError("refused"), False),
    ],
)
async def test_availability_follows_health(
    outcome: httpx.Response | Exception, available: bool
) -> None:
    seen: list[httpx.Request] = []

    assert await transcriber(outcome, seen).available() is available
    assert str(seen[0].url) == "http://speech.test/health"


@pytest.mark.anyio
async def test_without_health_url_is_unavailable() -> None:
    recognizer = OpenAITranscriber(base_url="http://speech.test/v1", model="m")

    assert await recognizer.available() is False
