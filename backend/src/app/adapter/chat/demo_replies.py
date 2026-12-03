import json
from collections import Counter
from xml.sax.saxutils import escape

from app.adapter.chat.demo_math import (
    coefficients,
    equation,
    growth,
    growth_inputs,
    number,
    quadratic_roots,
)

QUOTE_LIMIT = 300
LABEL_LIMIT = 16
BOX_WIDTH = 160
BOX_GAP = 60


def formula_reply(question: str, ru: bool) -> str:
    a, b, c = coefficients(question)
    roots = ", ".join(f"$x = {root}$" for root in quadratic_roots(a, b, c))
    discriminant = number(b * b - 4 * a * c)
    if ru:
        lead = f"Корни уравнения ${equation(a, b, c)}$ находит формула дискриминанта: {roots}."
        tail = ("Дискриминант", "Ещё одна классика — гауссов интеграл:")
        hint = "Добавьте в вопрос три числа, например «формула 2 5 -3», и демо решит это уравнение."
    else:
        lead = f"The quadratic formula solves ${equation(a, b, c)}$: {roots}."
        tail = ("Discriminant", "Another classic is the Gaussian integral:")
        hint = "Put three numbers in the question, e.g. “formula 2 5 -3”, to solve that equation."
    return (
        f"{lead}\n\n"
        "$$x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$\n\n"
        f"{tail[0]}: $D = b^2 - 4ac = {discriminant}$.\n\n"
        f"{tail[1]}\n\n"
        "$$\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}$$\n\n"
        f"{hint}\n"
    )


def chart_reply(question: str, ru: bool) -> str:
    principal, rate, steps = growth_inputs(question)
    rows = growth(principal, rate, steps)
    x, compound, simple = ("шаг", "сложный", "простой") if ru else ("step", "compound", "simple")
    final = rows[-1]
    if ru:
        lead = (
            f"За {steps} шагов при {number(rate)}% сумма {number(principal)} вырастет до "
            f"{number(final[1])} по сложному проценту против {number(final[2])} по простому."
        )
        title = f"Рост {number(principal)} при {number(rate)}% за шаг"
        hint = "Задайте свои числа: «график 5000 под 7% за 20 шагов»."
    else:
        lead = (
            f"After {steps} steps at {number(rate)}%, {number(principal)} grows to "
            f"{number(final[1])} with compound interest versus {number(final[2])} with simple."
        )
        title = f"Growth of {number(principal)} at {number(rate)}% per step"
        hint = "Use your own numbers: “chart 5000 at 7% over 20 steps”."
    chart = {
        "type": "line",
        "title": title,
        "x": x,
        "y": [compound, simple],
        "data": [{x: step, compound: c, simple: s} for step, c, s in rows],
    }
    shown = sorted({0, steps // 2, steps})
    table = "\n".join(
        f"| {step} | {number(rows[step][1])} | {number(rows[step][2])} |" for step in shown
    )
    return (
        f"{lead}\n\n```chart\n{json.dumps(chart, ensure_ascii=False)}\n```\n\n"
        f"| {x} | {compound} | {simple} |\n|---:|---:|---:|\n{table}\n\n{hint}\n"
    )


def svg_reply(question: str, ru: bool) -> str:
    labels = [_label(word) for word in question.split()[:3]]
    width = len(labels) * BOX_WIDTH + (len(labels) - 1) * BOX_GAP + 40
    parts = [
        (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 140" '
            'font-family="sans-serif" font-size="16">'
        ),
        (
            '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" '
            'markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#555"/>'
            "</marker></defs>"
        ),
    ]
    for index, label in enumerate(labels):
        left = 20 + index * (BOX_WIDTH + BOX_GAP)
        parts.append(
            f'<rect x="{left}" y="40" width="{BOX_WIDTH}" height="60" rx="10" '
            'fill="#eef3ff" stroke="#3b5bdb" stroke-width="2"/>'
        )
        parts.append(
            f'<text x="{left + BOX_WIDTH // 2}" y="76" text-anchor="middle">{label}</text>'
        )
        if index:
            parts.append(
                f'<line x1="{left - BOX_GAP}" y1="70" x2="{left - 4}" y2="70" stroke="#555" '
                'stroke-width="2" marker-end="url(#arrow)"/>'
            )
    parts.append("</svg>")
    chain = " → ".join(f"«{label}»" if ru else f"“{label}”" for label in labels)
    lead = (
        f"Схема связывает первые слова вопроса: {chain}."
        if ru
        else f"The diagram links the first words of your question: {chain}."
    )
    return f"{lead}\n\n```svg\n" + "\n".join(parts) + "\n```\n"


def code_reply(question: str, ru: bool) -> str:
    text = _plain(question)
    counts = Counter(word.lower() for word in text.split()).most_common(5)
    output = "\n".join(f"{word} {count}" for word, count in counts)
    if ru:
        lead = "Вот программа на Python, которая считает самые частые слова вашего вопроса."
        result = "Результат для вашего вопроса:"
    else:
        lead = "Here is a Python program that counts the most frequent words of your question."
        result = "Output for your question:"
    return (
        f"{lead}\n\n```python\nfrom collections import Counter\n\n"
        f"text = {text!r}\n"
        "counts = Counter(word.lower() for word in text.split())\n"
        "for word, count in counts.most_common(5):\n"
        "    print(word, count)\n```\n\n"
        f"{result}\n\n```text\n{output}\n```\n"
    )


def overview_reply(question: str, ru: bool) -> str:
    quoted = _plain(question)[:QUOTE_LIMIT]
    quote = "\n".join(f"> {line}" if line.strip() else ">" for line in quoted.splitlines())
    words, chars = len(question.split()), len(question)
    if ru:
        return (
            "Это офлайн-демо: ответ вычислен из вашего вопроса без языковой модели.\n\n"
            f"{quote}\n\n| Показатель | Значение |\n|---|---:|\n"
            f"| Слов | {words} |\n| Символов | {chars} |\n\n"
            "Демо умеет показать:\n\n"
            "- **формулу** — «покажи формулу 2 5 -3»;\n"
            "- **график** — «нарисуй график 1000 под 7% за 12 шагов»;\n"
            "- **SVG-схему** — «нарисуй схему клиент сервер база»;\n"
            "- **код** — «покажи код».\n\n"
            "Настоящая модель подключается переменной `CHAT_MODEL=openai`.\n"
        )
    return (
        "This is the offline demo: the reply is computed from your question without a model.\n\n"
        f"{quote}\n\n| Metric | Value |\n|---|---:|\n"
        f"| Words | {words} |\n| Characters | {chars} |\n\n"
        "The demo can show:\n\n"
        "- **a formula** — “show the formula 2 5 -3”;\n"
        "- **a chart** — “draw a chart of 1000 at 7% over 12 steps”;\n"
        "- **an SVG diagram** — “draw a diagram client server database”;\n"
        "- **code** — “show some code”.\n\n"
        "Set `CHAT_MODEL=openai` to connect a real model.\n"
    )


def _plain(text: str) -> str:
    return text.replace("`", "'")


def _label(word: str) -> str:
    return escape(_plain(word)[:LABEL_LIMIT])
