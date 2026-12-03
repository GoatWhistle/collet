import json
import re
from xml.etree import ElementTree

import pytest

from app.adapter.chat.demo import DemoChatModel, chunks
from app.domain.chat import ChatTurn, Conversation, Language, Role, StepUpdate, TextDelta


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


async def reply(question: str, language: Language = Language.EN) -> tuple[str, list[StepUpdate]]:
    conversation = Conversation(turns=(ChatTurn(Role.USER, question),), language=language)
    text, steps = "", []
    async for event in DemoChatModel(delay_s=0).stream(conversation):
        if isinstance(event, TextDelta):
            text += event.text
        else:
            steps.append(event)
    return text, steps


def fenced(text: str, language: str) -> str:
    match = re.search(rf"```{language}\n(.*?)\n```", text, re.DOTALL)
    assert match is not None, text
    return match.group(1)


@pytest.mark.anyio
async def test_chart_reply_has_consistent_computed_series() -> None:
    text, steps = await reply("chart of 1000 at 7% over 12 steps")

    chart = json.loads(fenced(text, "chart"))
    assert chart["type"] == "line"
    assert len(chart["data"]) == 13
    for row in chart["data"]:
        assert set(row) == {chart["x"], *chart["y"]}
        assert all(isinstance(row[key], int | float) for key in chart["y"])
    assert chart["data"][-1]["compound"] == pytest.approx(1000 * 1.07**12, abs=0.01)
    assert "| step | compound | simple |" in text
    assert [step.status.value for step in steps] == ["running", "done"]


@pytest.mark.anyio
async def test_russian_chart_uses_defaults() -> None:
    text, _ = await reply("нарисуй график", Language.RU)

    chart = json.loads(fenced(text, "chart"))
    assert chart["x"] == "шаг"
    assert len(chart["data"]) == 11
    assert text.startswith("За 10 шагов")


@pytest.mark.anyio
async def test_svg_reply_is_escaped_well_formed_xml() -> None:
    text, _ = await reply("draw a <script>&diagram")

    root = ElementTree.fromstring(fenced(text, "svg"))
    assert root.tag == "{http://www.w3.org/2000/svg}svg"
    assert root.get("viewBox")
    labels = [node.text for node in root.iter("{http://www.w3.org/2000/svg}text")]
    assert labels == ["draw", "a", "<script>&diagram"]
    assert not list(root.iter("{http://www.w3.org/2000/svg}script"))


@pytest.mark.anyio
async def test_formula_reply_solves_given_quadratic() -> None:
    text, _ = await reply("formula 1 -5 6")

    assert "$$" in text
    assert "$x = 3$" in text
    assert "$x = 2$" in text
    assert "\\sqrt{\\pi}" in text


@pytest.mark.anyio
async def test_code_reply_contains_python_and_its_output() -> None:
    text, _ = await reply("show code code")

    assert "from collections import Counter" in fenced(text, "python")
    assert "code 2" in fenced(text, "text")


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("language", "expected"),
    [(Language.EN, "| Words | 3 |"), (Language.RU, "| Слов | 3 |")],
)
async def test_overview_counts_question(language: Language, expected: str) -> None:
    text, steps = await reply("tell me something", language)

    assert "> tell me something" in text
    assert expected in text
    assert steps == []


@pytest.mark.anyio
async def test_reply_is_deterministic() -> None:
    assert await reply("chart 50 5% 3") == await reply("chart 50 5% 3")


def test_chunks_preserve_text() -> None:
    text = "  one two\n\nthree  four five six seven "

    parts = chunks(text)

    assert "".join(parts) == text
    assert len(parts) > 1
