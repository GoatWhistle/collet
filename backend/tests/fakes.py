from collections.abc import AsyncIterator, Sequence
from dataclasses import dataclass, field

from app.domain.chat import Conversation, ReplyEvent
from app.domain.speech import Transcript
from app.usecase.interface import LogValue


@dataclass
class RecordingLogger:
    records: list[tuple[str, str, dict[str, LogValue]]] = field(default_factory=list)

    def info(self, event: str, **fields: LogValue) -> None:
        self.records.append(("info", event, fields))

    def warning(self, event: str, **fields: LogValue) -> None:
        self.records.append(("warning", event, fields))

    def error(self, event: str, *, exc: BaseException | None = None, **fields: LogValue) -> None:
        self.records.append(("error", event, fields))


@dataclass
class ScriptedChatModel:
    events: Sequence[ReplyEvent]
    failure: Exception | None = None
    name: str = "scripted"
    seen: list[Conversation] = field(default_factory=list)
    closed: bool = False

    async def stream(self, conversation: Conversation) -> AsyncIterator[ReplyEvent]:
        self.seen.append(conversation)
        try:
            for event in self.events:
                yield event
            if self.failure is not None:
                raise self.failure
        finally:
            self.closed = True

    async def aclose(self) -> None:
        return None


@dataclass
class FakeRecognizer:
    text: str = "привет"
    failure: Exception | None = None
    up: bool = True
    calls: list[tuple[bytes, str, str]] = field(default_factory=list)

    async def transcribe(self, audio: bytes, filename: str, language: str) -> Transcript:
        self.calls.append((audio, filename, language))
        if self.failure is not None:
            raise self.failure
        return Transcript(self.text)

    async def available(self) -> bool:
        return self.up

    async def aclose(self) -> None:
        return None
