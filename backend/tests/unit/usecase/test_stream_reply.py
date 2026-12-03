import pytest
from fakes import RecordingLogger, ScriptedChatModel

from app.domain.chat import ChatTurn, Language, Role, StepStatus, StepUpdate, TextDelta
from app.domain.errors import InvalidConversation, ModelFailure
from app.usecase.chat import ReplyFailed, ReplyFinished, ReplyOutput, ReplyStarted, StreamReply

QUESTION = [ChatTurn(Role.USER, "How are you?")]


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


async def collect(use_case: StreamReply, language: Language = Language.EN) -> list[ReplyOutput]:
    return [output async for output in use_case(QUESTION, language)]


@pytest.mark.anyio
async def test_streams_start_events_and_full_text() -> None:
    step = StepUpdate("1", "search", StepStatus.DONE)
    model = ScriptedChatModel([TextDelta("Fine, "), step, TextDelta("thanks.")])
    use_case = StreamReply(model, RecordingLogger(), new_id=lambda: "id-1")

    outputs = await collect(use_case)

    assert outputs == [
        ReplyStarted(message_id="id-1", model="scripted"),
        TextDelta("Fine, "),
        step,
        TextDelta("thanks."),
        ReplyFinished(text="Fine, thanks."),
    ]


@pytest.mark.anyio
async def test_model_receives_system_prompt_and_language() -> None:
    model = ScriptedChatModel([TextDelta("ok")])

    await collect(StreamReply(model, RecordingLogger()), Language.RU)

    [conversation] = model.seen
    assert conversation.language is Language.RU
    assert "```chart" in conversation.system
    assert "$$...$$" in conversation.system
    assert "Russian" in conversation.system


@pytest.mark.anyio
async def test_model_failure_ends_with_error_event_and_is_logged() -> None:
    model = ScriptedChatModel([TextDelta("partial")], failure=ModelFailure("HTTP 500 key=secret"))
    logger = RecordingLogger()

    outputs = await collect(StreamReply(model, logger))

    assert outputs[-1] == ReplyFailed(code="model_failure")
    assert not any(isinstance(output, ReplyFinished) for output in outputs)
    assert logger.records[0][:2] == ("warning", "chat_model_failure")
    assert model.closed


@pytest.mark.anyio
async def test_unexpected_failure_becomes_internal_error() -> None:
    model = ScriptedChatModel([], failure=RuntimeError("boom"))
    logger = RecordingLogger()

    outputs = await collect(StreamReply(model, logger))

    assert outputs[-1] == ReplyFailed(code="internal_error")
    assert logger.records[0][:2] == ("error", "chat_stream_failure")


def test_invalid_conversation_raises_before_streaming() -> None:
    model = ScriptedChatModel([TextDelta("never")])
    use_case = StreamReply(model, RecordingLogger())

    with pytest.raises(InvalidConversation):
        use_case([ChatTurn(Role.ASSISTANT, "Hi")], Language.EN)

    assert model.seen == []


@pytest.mark.anyio
async def test_closing_reply_closes_model_stream() -> None:
    model = ScriptedChatModel([TextDelta("a"), TextDelta("b"), TextDelta("c")])
    outputs = StreamReply(model, RecordingLogger())(QUESTION, Language.EN)

    assert isinstance(await anext(outputs), ReplyStarted)
    assert await anext(outputs) == TextDelta("a")
    await outputs.aclose()

    assert model.closed
