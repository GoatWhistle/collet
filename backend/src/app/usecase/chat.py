from collections.abc import AsyncGenerator, Callable, Sequence
from dataclasses import dataclass
from uuid import uuid4

from app.domain.chat import ChatTurn, Conversation, Language, StepUpdate, TextDelta
from app.domain.errors import ChatUnavailable, ModelFailure
from app.usecase.chat_prompt import system_prompt
from app.usecase.interface import ChatModel, Logger


@dataclass(frozen=True, slots=True)
class ReplyStarted:
    message_id: str
    model: str


@dataclass(frozen=True, slots=True)
class ReplyFinished:
    text: str


@dataclass(frozen=True, slots=True)
class ReplyFailed:
    code: str


type ReplyOutput = ReplyStarted | TextDelta | StepUpdate | ReplyFinished | ReplyFailed


def new_message_id() -> str:
    return str(uuid4())


class StreamReply:
    def __init__(
        self,
        model: ChatModel | None,
        logger: Logger,
        new_id: Callable[[], str] = new_message_id,
    ) -> None:
        self._model = model
        self._logger = logger
        self._new_id = new_id

    def __call__(
        self, turns: Sequence[ChatTurn], language: Language
    ) -> AsyncGenerator[ReplyOutput, None]:
        if self._model is None:
            raise ChatUnavailable()
        conversation = Conversation(
            turns=tuple(turns), language=language, system=system_prompt(language)
        )
        return self._run(self._model, conversation)

    async def _run(
        self, model: ChatModel, conversation: Conversation
    ) -> AsyncGenerator[ReplyOutput, None]:
        yield ReplyStarted(message_id=self._new_id(), model=model.name)
        parts: list[str] = []
        events = model.stream(conversation)
        try:
            async for event in events:
                if isinstance(event, TextDelta):
                    parts.append(event.text)
                yield event
        except ModelFailure as exc:
            self._logger.warning("chat_model_failure", model=model.name, detail=exc.message)
            yield ReplyFailed(code=ModelFailure.code)
            return
        except Exception as exc:  # noqa: BLE001 - the stream must end with an error event
            self._logger.error("chat_stream_failure", exc=exc, model=model.name)
            yield ReplyFailed(code="internal_error")
            return
        finally:
            if isinstance(events, AsyncGenerator):
                await events.aclose()
        yield ReplyFinished(text="".join(parts))
