import pytest
from fakes import FakeRecognizer
from fastapi.testclient import TestClient

from app.controller.speech.router import speech_recognition
from app.domain.errors import InvalidAudio, SpeechUnavailable
from app.main import create_app
from app.settings import Settings
from app.usecase.speech import SpeechPolicy, SpeechRecognition

POLICY = SpeechPolicy(model="multilingual_v2_rnnt", languages=("ru", "en"), max_bytes=16)


def client(recognizer: FakeRecognizer | None) -> TestClient:
    app = create_app(Settings())
    use_case = SpeechRecognition(recognizer, POLICY)
    app.dependency_overrides[speech_recognition] = lambda: use_case
    return TestClient(app)


def upload(http: TestClient, audio: bytes, **form: str) -> tuple[int, dict[str, str]]:
    response = http.post(
        "/api/v1/audio/transcriptions",
        files={"file": ("voice.wav", audio, "audio/wav")},
        data=form,
    )
    return response.status_code, response.json()


def test_transcribes_with_default_language() -> None:
    recognizer = FakeRecognizer(text="привет")

    with client(recognizer) as http:
        status, body = upload(http, b"RIFF", model="whisper-1")

    assert (status, body) == (200, {"text": "привет"})
    assert recognizer.calls == [(b"RIFF", "voice.wav", "ru")]


@pytest.mark.parametrize(
    ("recognizer", "audio", "form", "status", "code"),
    [
        (FakeRecognizer(), b"x" * 17, {}, 413, "audio_too_large"),
        (FakeRecognizer(), b"", {}, 422, "invalid_audio"),
        (FakeRecognizer(), b"RIFF", {"language": "de"}, 422, "invalid_audio"),
        (FakeRecognizer(failure=InvalidAudio("HTTP 400")), b"RIFF", {}, 422, "invalid_audio"),
        (FakeRecognizer(text=" "), b"RIFF", {}, 422, "speech_not_detected"),
        (FakeRecognizer(failure=SpeechUnavailable("down")), b"RIFF", {}, 503, "speech_unavailable"),
        (None, b"RIFF", {}, 503, "speech_unavailable"),
    ],
    ids=["too-large", "empty", "language", "upstream-4xx", "silence", "upstream-down", "off"],
)
def test_failures_use_error_envelope(
    recognizer: FakeRecognizer | None, audio: bytes, form: dict[str, str], status: int, code: str
) -> None:
    with client(recognizer) as http:
        got_status, body = upload(http, audio, **form)

    assert (got_status, body["code"]) == (status, code)


def test_missing_file_is_validation_error() -> None:
    with client(FakeRecognizer()) as http:
        response = http.post("/api/v1/audio/transcriptions", data={"language": "ru"})

    assert response.status_code == 422
    assert response.json()["code"] == "validation_error"


def test_status_without_speech_url_is_unavailable() -> None:
    with TestClient(create_app(Settings(speech_url=None))) as http:
        response = http.get("/api/v1/speech")

    assert response.status_code == 200
    assert response.json() == {
        "available": False,
        "model": "multilingual_v2_rnnt",
        "languages": ["ru", "en"],
        "max_bytes": 10 * 1024 * 1024,
    }


def test_status_reports_available_recognizer() -> None:
    with client(FakeRecognizer(up=True)) as http:
        body = http.get("/api/v1/speech").json()

    assert body == {
        "available": True,
        "model": "multilingual_v2_rnnt",
        "languages": ["ru", "en"],
        "max_bytes": 16,
    }
