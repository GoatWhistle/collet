import pytest
from fakes import FakeRecognizer

from app.domain.errors import AudioTooLarge, InvalidAudio, SpeechUnavailable
from app.domain.speech import Transcript
from app.usecase.speech import SpeechPolicy, SpeechRecognition, SpeechStatus

POLICY = SpeechPolicy(model="whisper-1", languages=("ru", "en"), max_bytes=8)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_transcribes_through_recognizer() -> None:
    recognizer = FakeRecognizer(text="hello")

    transcript = await SpeechRecognition(recognizer, POLICY).transcribe(b"wav", "a.wav", "en")

    assert transcript == Transcript("hello")
    assert recognizer.calls == [(b"wav", "a.wav", "en")]


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("audio", "language", "error"),
    [
        (b"", "ru", InvalidAudio),
        (b"123456789", "ru", AudioTooLarge),
        (b"wav", "de", InvalidAudio),
    ],
)
async def test_rejects_invalid_input_before_recognizer(
    audio: bytes, language: str, error: type[Exception]
) -> None:
    recognizer = FakeRecognizer()

    with pytest.raises(error):
        await SpeechRecognition(recognizer, POLICY).transcribe(audio, "a.wav", language)

    assert recognizer.calls == []


@pytest.mark.anyio
async def test_missing_recognizer_is_unavailable() -> None:
    use_case = SpeechRecognition(None, POLICY)

    with pytest.raises(SpeechUnavailable):
        await use_case.transcribe(b"wav", "a.wav", "ru")
    assert await use_case.status() == SpeechStatus(False, "whisper-1", ("ru", "en"), 8)


@pytest.mark.anyio
@pytest.mark.parametrize("up", [True, False])
async def test_status_reports_recognizer_availability(up: bool) -> None:
    status = await SpeechRecognition(FakeRecognizer(up=up), POLICY).status()

    assert status.available is up
