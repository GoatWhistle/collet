import pytest

from app.domain.chat import MAX_TURN_CHARS, MAX_TURNS, ChatTurn, Conversation, Language, Role
from app.domain.errors import InvalidConversation

USER = ChatTurn(Role.USER, "Hello")
ASSISTANT = ChatTurn(Role.ASSISTANT, "Hi")


def test_valid_conversation_exposes_last_question() -> None:
    conversation = Conversation(turns=(USER, ASSISTANT, ChatTurn(Role.USER, "Why?")))

    assert conversation.question == "Why?"
    assert conversation.language is Language.RU


def test_boundary_sizes_are_accepted() -> None:
    long_turn = ChatTurn(Role.USER, "x" * MAX_TURN_CHARS)

    assert len(Conversation(turns=(long_turn,) * MAX_TURNS).turns) == MAX_TURNS


@pytest.mark.parametrize(
    "turns",
    [
        (),
        (USER,) * (MAX_TURNS + 1),
        (ChatTurn(Role.USER, "x" * (MAX_TURN_CHARS + 1)),),
        (ChatTurn(Role.USER, "   "),),
        (USER, ASSISTANT),
    ],
    ids=["empty", "too-many", "too-long", "blank", "assistant-last"],
)
def test_invalid_conversation_is_rejected(turns: tuple[ChatTurn, ...]) -> None:
    with pytest.raises(InvalidConversation):
        Conversation(turns=turns)
