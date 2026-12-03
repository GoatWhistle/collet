import asyncio
import re
from collections.abc import AsyncIterator, Callable

from app.adapter.chat.demo_replies import (
    chart_reply,
    code_reply,
    formula_reply,
    overview_reply,
    svg_reply,
)
from app.domain.chat import Conversation, Language, ReplyEvent, StepStatus, StepUpdate, TextDelta

MODEL_NAME = "demo"
WORDS_PER_CHUNK = 3
TOKEN = re.compile(r"\S+\s*|\s+")

type Reply = Callable[[str, bool], str]

TOPICS: tuple[tuple[str, tuple[str, ...], Reply], ...] = (
    ("compute_chart", ("chart", "graph", "plot", "график", "диаграм"), chart_reply),
    ("solve_formula", ("formula", "latex", "equation", "формул", "уравнен"), formula_reply),
    ("draw_svg", ("svg", "diagram", "draw", "схем", "рисун", "нарису"), svg_reply),
    ("write_code", ("code", "python", "program", "код", "программ"), code_reply),
)


class DemoChatModel:
    def __init__(self, delay_s: float = 0.02) -> None:
        self._delay_s = delay_s

    @property
    def name(self) -> str:
        return MODEL_NAME

    async def stream(self, conversation: Conversation) -> AsyncIterator[ReplyEvent]:
        question = conversation.question
        ru = conversation.language is Language.RU
        step, reply = select_reply(question)
        if step is not None:
            yield StepUpdate(id="1", name=step, status=StepStatus.RUNNING)
        text = reply(question, ru)
        if step is not None:
            yield StepUpdate(id="1", name=step, status=StepStatus.DONE)
        for chunk in chunks(text):
            if self._delay_s:
                await asyncio.sleep(self._delay_s)
            yield TextDelta(chunk)

    async def aclose(self) -> None:
        return None


def select_reply(question: str) -> tuple[str | None, Reply]:
    lowered = question.lower()
    for step, keywords, reply in TOPICS:
        if any(keyword in lowered for keyword in keywords):
            return step, reply
    return None, overview_reply


def chunks(text: str) -> list[str]:
    tokens = TOKEN.findall(text)
    return [
        "".join(tokens[start : start + WORDS_PER_CHUNK])
        for start in range(0, len(tokens), WORDS_PER_CHUNK)
    ]
