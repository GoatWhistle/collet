import pytest

from app.domain.errors import AudioTooLarge, InvalidAudio, SpeechNotDetected
from app.domain.speech import Transcript, check_audio


def test_transcript_needs_text() -> None:
    with pytest.raises(SpeechNotDetected):
        Transcript("  \n")


def test_audio_size_limits() -> None:
    check_audio(10, 10)

    with pytest.raises(InvalidAudio):
        check_audio(0, 10)
    with pytest.raises(AudioTooLarge):
        check_audio(11, 10)
