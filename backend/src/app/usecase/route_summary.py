from app.usecase.dialog_reply import items
from app.usecase.dto import JsonObject

LEVELS = {"high": "высокий", "medium": "средний"}
HELP = "Я объясняю маршрут и перестраиваю его по указаниям. Попробуйте один из примеров."


def overview(report: JsonObject) -> str:
    segments = _segments(report)
    if not segments:
        return "В маршруте нет операций."
    count = sum(len(ops) for _, ops in segments)
    path = ", ".join(f"{_span(ops)} на {machine}" for machine, ops in segments)
    notes = concerns(report) or ["Маршрут согласован, карты оформлены."]
    return " ".join([f"Маршрут из {count} {_operations(count)}: {path}.", *notes])


def concerns(report: JsonObject) -> list[str]:
    notes: list[str] = []
    blocked = items(report, "blocked")
    if blocked:
        notes.append("Без станка: " + ", ".join(str(b.get("operation_id")) for b in blocked) + ".")
    forecast = report.get("forecast")
    risks = items(forecast, "risks") if isinstance(forecast, dict) else []
    risky = [r for r in risks if r.get("level") in LEVELS]
    if risky:
        levels = ", ".join(f"{r.get('machine_id')} {LEVELS[str(r.get('level'))]}" for r in risky)
        notes.append(f"Риск отказа: {levels}.")
    notes.extend(
        f"Нужен ваш выбор: {d.get('question')}"
        for d in items(report, "decisions")
        if d.get("chosen") is None
    )
    return notes


def examples(report: JsonObject) -> list[str]:
    machining = [s for s in items(report, "steps") if s.get("kind") == "machining"]
    if not machining:
        return ["Объясни маршрут"]
    first = machining[0]
    other = next((s for s in machining if s.get("machine_id") != first.get("machine_id")), first)
    return [
        "Объясни маршрут",
        f"Почему {other.get('operation_id')} на {other.get('machine_id')}?",
        f"Не используй {first.get('machine_id')}",
    ]


def _segments(report: JsonObject) -> list[tuple[str, list[str]]]:
    result: list[tuple[str, list[str]]] = []
    for step in items(report, "steps"):
        if step.get("kind") == "transport":
            continue
        machine, operation = str(step.get("machine_id")), str(step.get("operation_id"))
        if result and result[-1][0] == machine:
            result[-1][1].append(operation)
        else:
            result.append((machine, [operation]))
    return result


def _span(operations: list[str]) -> str:
    if len(operations) == 1:
        return operations[0]
    if len(operations) == 2:
        return f"{operations[0]} и {operations[1]}"
    return f"{operations[0]}–{operations[-1]}"


def _operations(count: int) -> str:
    return "операции" if count % 10 == 1 and count % 100 != 11 else "операций"
