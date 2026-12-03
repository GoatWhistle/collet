from typing import Literal

from pydantic import BaseModel, Field

from app.domain.chat import MAX_TURN_CHARS, MAX_TURNS


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_TURN_CHARS)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=MAX_TURNS)
    language: Literal["ru", "en"] = "ru"
