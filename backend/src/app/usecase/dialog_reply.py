from app.domain.directive import Directive, DirectiveKind
from app.usecase.dto import JsonObject, JsonValue
from app.usecase.report_json import reason_text

OBJECTIVE_TEXT = {
    "balanced": "баланс риска и переустановов",
    "risk": "минимальный риск отказа",
    "setups": "минимум смен рабочего места",
}


def describe(directive: Directive) -> str:
    kind, op, machine = directive.kind, directive.operation_id, directive.machine_id
    if kind is DirectiveKind.FORBID_MACHINE:
        return f"не использовать {machine}" + (f" для {op}" if op else "")
    if kind is DirectiveKind.PIN_MACHINE:
        return f"выполнить {op} на {machine}"
    if kind is DirectiveKind.SKIP_OPERATION:
        return f"исключить операцию {op}"
    if kind is DirectiveKind.RESTORE_OPERATION:
        return f"вернуть операцию {op}"
    if kind is DirectiveKind.EXCLUDE_ELEMENT:
        return f"не обрабатывать элемент {directive.element_id}"
    if kind is DirectiveKind.ORDER:
        return f"{op} раньше {directive.other_operation_id}"
    if kind is DirectiveKind.ACCEPT_RISK:
        return f"принять риск {machine}" + (f" для {op}" if op else "")
    if kind is DirectiveKind.OBJECTIVE:
        return "цель: " + OBJECTIVE_TEXT.get(directive.value or "", directive.value or "")
    if kind is DirectiveKind.CLEAR:
        scope = " ".join(x for x in (op, machine, directive.element_id) if x)
        return f"снять указания {scope}".strip() if scope else "снять все указания"
    return kind.value


def route_of(report: JsonObject) -> tuple[tuple[str, str, str], ...]:
    return tuple(
        (str(s.get("number")), str(s.get("operation_id")), str(s.get("machine_id")))
        for s in items(report, "steps")
    )


def changes(before: JsonObject, after: JsonObject) -> list[JsonObject]:
    old = _assignments(before)
    new = _assignments(after)
    result: list[JsonObject] = []
    for operation_id in dict.fromkeys([*old, *new]):
        was, now = old.get(operation_id), new.get(operation_id)
        if was == now:
            continue
        kind = "added" if was is None else "removed" if now is None else "reassigned"
        result.append({"operation_id": operation_id, "before": was, "after": now, "change": kind})
    return result


def explain_step(report: JsonObject, operation_id: str) -> str:
    step = next((s for s in items(report, "steps") if s.get("operation_id") == operation_id), None)
    if step is None:
        blocked = next(
            (b for b in items(report, "blocked") if b.get("operation_id") == operation_id), None
        )
        if blocked is not None:
            return f"{operation_id} без станка: {reason_text(blocked.get('reason'))}."
        return f"{operation_id} нет в маршруте."
    head = f"{step.get('number')} {operation_id} «{step.get('name')}»"
    lines = [f"{head} на {step.get('machine_id')}: {reason_text(step.get('reason'))}."]
    for candidate in items(step, "candidates"):
        if candidate.get("machine_id") == step.get("machine_id"):
            continue
        rejected = candidate.get("rejected_because")
        delta = candidate.get("cost_delta")
        if rejected:
            lines.append(f"{candidate.get('machine_id')}: {reason_text(rejected)}.")
        elif isinstance(delta, (int, float)) and delta < 1e-9:
            lines.append(
                f"{candidate.get('machine_id')}: равноценен (тот же риск и число смен), "
                "выбран первый по A05_01."
            )
        elif isinstance(delta, (int, float)):
            lines.append(
                f"{candidate.get('machine_id')}: допустим, но дороже на {delta:.2f} "
                "(риск и смены рабочего места)."
            )
    return " ".join(lines)


def compose(
    understood: list[str],
    outcomes: list[JsonObject],
    moved: list[JsonObject],
    after: JsonObject | None,
    explanations: list[str],
    issues: list[str],
) -> str:
    parts: list[str] = []
    if understood:
        parts.append("Понял: " + "; ".join(understood) + ".")
    rejected = [o for o in outcomes if o.get("status") == "rejected"]
    if rejected:
        parts.append(f"Отклонено проверками цеха указаний: {len(rejected)}.")
    if moved:
        parts.append("Изменения: " + ", ".join(_change_text(c) for c in moved) + ".")
    elif after is not None:
        parts.append("Назначения станков не изменились.")
    if after is not None:
        parts.extend(_after_notes(after))
    parts.extend(explanations)
    parts.extend(issues)
    return " ".join(parts) or "Не понял запрос. Пример: «OP40 на M03», «не используй M01»."


def _change_text(change: JsonObject) -> str:
    operation_id, before, after = (
        change.get("operation_id"),
        change.get("before"),
        change.get("after"),
    )
    if before is None:
        return f"{operation_id} добавлена на {after}"
    if after is None:
        return f"{operation_id} убрана из маршрута"
    return f"{operation_id} {before} → {after}"


def _after_notes(report: JsonObject) -> list[str]:
    notes: list[str] = []
    repairs = items(report, "repairs")
    if repairs:
        notes.append(
            "Контролёр нашёл и исправил: "
            + "; ".join(f"{r.get('problem')} → {r.get('action')}" for r in repairs[:4])
            + "."
        )
    blocked = items(report, "blocked")
    if blocked:
        notes.append("Без станка: " + ", ".join(str(b.get("operation_id")) for b in blocked) + ".")
    pending = [d for d in items(report, "decisions") if d.get("chosen") is None]
    if pending:
        notes.append("Нужен ваш выбор: " + " ".join(str(d.get("question")) for d in pending))
    return notes


def items(report: JsonObject, key: str) -> list[JsonObject]:
    value: JsonValue = report.get(key)
    return [item for item in value if isinstance(item, dict)] if isinstance(value, list) else []


def _assignments(report: JsonObject) -> dict[str, str]:
    result = {
        str(s.get("operation_id")): str(s.get("machine_id"))
        for s in items(report, "steps")
        if s.get("kind") != "transport"
    }
    for blocked in items(report, "blocked"):
        result[str(blocked.get("operation_id"))] = "без станка"
    return result
