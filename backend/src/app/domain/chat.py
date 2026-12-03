from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum

from app.domain.errors import InvalidConversation

MAX_TURNS = 50
MAX_TURN_CHARS = 8000


class Role(StrEnum):
    USER = "user"
    ASSISTANT = "assistant"


class Language(StrEnum):
    RU = "ru"
    EN = "en"


class StepStatus(StrEnum):
    RUNNING = "running"
    DONE = "done"
    ERROR = "error"


@dataclass(frozen=True, slots=True)
class ChatTurn:
    role: Role
    content: str


@dataclass(frozen=True, slots=True)
class Conversation:
    turns: Sequence[ChatTurn]
    language: Language = Language.RU
    system: str = ""

    def __post_init__(self) -> None:
        if not 1 <= len(self.turns) <= MAX_TURNS:
            raise InvalidConversation(f"Conversation needs 1 to {MAX_TURNS} messages")
        for index, turn in enumerate(self.turns):
            if not turn.content.strip() or len(turn.content) > MAX_TURN_CHARS:
                raise InvalidConversation(
                    f"Message {index} needs 1 to {MAX_TURN_CHARS} non-blank characters"
                )
        if self.turns[-1].role is not Role.USER:
            raise InvalidConversation("The last message must come from the user")

    @property
    def question(self) -> str:
        return self.turns[-1].content


@dataclass(frozen=True, slots=True)
class TextDelta:
    text: str


@dataclass(frozen=True, slots=True)
class StepUpdate:
    id: str
    name: str
    status: StepStatus


type ReplyEvent = TextDelta | StepUpdate
