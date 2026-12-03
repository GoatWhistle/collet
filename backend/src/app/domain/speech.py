from dataclasses import dataclass

from app.domain.errors import AudioTooLarge, InvalidAudio, SpeechNotDetected


@dataclass(frozen=True, slots=True)
class Transcript:
    text: str

    def __post_init__(self) -> None:
        if not self.text.strip():
            raise SpeechNotDetected()


def check_audio(size: int, max_bytes: int) -> None:
    if size == 0:
        raise InvalidAudio("Audio file is empty")
    if size > max_bytes:
        raise AudioTooLarge(f"Audio file exceeds {max_bytes} bytes")
