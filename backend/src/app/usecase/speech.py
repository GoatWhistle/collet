from collections.abc import Sequence
from dataclasses import dataclass

from app.domain.errors import InvalidAudio, SpeechUnavailable
from app.domain.speech import Transcript, check_audio
from app.usecase.interface import SpeechRecognizer


@dataclass(frozen=True, slots=True)
class SpeechPolicy:
    model: str
    languages: Sequence[str]
    max_bytes: int


@dataclass(frozen=True, slots=True)
class SpeechStatus:
    available: bool
    model: str
    languages: Sequence[str]
    max_bytes: int


class SpeechRecognition:
    def __init__(self, recognizer: SpeechRecognizer | None, policy: SpeechPolicy) -> None:
        self._recognizer = recognizer
        self._policy = policy

    @property
    def max_bytes(self) -> int:
        return self._policy.max_bytes

    async def status(self) -> SpeechStatus:
        available = self._recognizer is not None and await self._recognizer.available()
        return SpeechStatus(
            available=available,
            model=self._policy.model,
            languages=tuple(self._policy.languages),
            max_bytes=self._policy.max_bytes,
        )

    async def transcribe(self, audio: bytes, filename: str, language: str) -> Transcript:
        check_audio(len(audio), self._policy.max_bytes)
        if language not in self._policy.languages:
            raise InvalidAudio(f"Language {language!r} is not supported")
        if self._recognizer is None:
            raise SpeechUnavailable("Speech recognition is not configured")
        return await self._recognizer.transcribe(audio, filename, language)
