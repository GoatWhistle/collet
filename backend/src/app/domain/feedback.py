import re
from dataclasses import dataclass, field, replace

from app.domain.directive import Directive, DirectiveKind
from app.domain.feedback_patterns import (
    ACCEPT,
    CLAUSES,
    ELSEWHERE,
    EXPLAIN,
    FIRST_THEN,
    NEGATION,
    OBJECTIVES,
    ORDER_PAIR,
    OVERVIEW,
    RELEASE,
    RESET,
    RESTORE,
    RISK_WORD,
    ROLE_BEFORE,
)
from app.domain.vocabulary import (
    Vocabulary,
    ambiguous_operations,
    elements_in,
    machines_in,
    normalize,
    operations_in,
)


@dataclass(slots=True, kw_only=True)
class Interpretation:
    directives: list[Directive] = field(default_factory=list)
    explain: list[str] = field(default_factory=list)
    issues: list[str] = field(default_factory=list)
    suggestions: list[str] = field(default_factory=list)
    overview: bool = False

    @property
    def understood(self) -> bool:
        return bool(self.directives or self.explain or self.overview)


def interpret(text: str, vocab: Vocabulary) -> Interpretation:
    result = Interpretation()
    rest = _orders(normalize(text), vocab, result)
    for clause in (c.strip() for c in CLAUSES.split(rest)):
        if clause:
            _clause(clause, vocab, result)
    note = text.strip()[:200]
    result.directives = [replace(d, origin="chat", note=note) for d in result.directives]
    return result


def _orders(text: str, vocab: Vocabulary, result: Interpretation) -> str:
    for match in list(ORDER_PAIR.finditer(text)):
        first = operations_in(match.group(1), vocab)
        second = operations_in(match.group(3), vocab)
        if first and second:
            before, after = (first[0], second[0])
            if match.group(2) in ("после", "after"):
                before, after = after, before
            result.directives.append(_order(before, after))
            text = text.replace(match.group(0), " ")
    for match in list(FIRST_THEN.finditer(text)):
        head = match.group(1) or match.group(3) or ""
        tail = match.group(2) or match.group(4) or ""
        first, second = operations_in(head, vocab), operations_in(tail, vocab)
        if first and second:
            result.directives.append(_order(first[0], second[0]))
            text = text.replace(match.group(0), " ")
    return text


def _clause(clause: str, vocab: Vocabulary, result: Interpretation) -> None:
    operations = operations_in(clause, vocab)
    issues_before = len(result.issues)
    machines = _machines(clause, vocab, result)
    known_issue = len(result.issues) > issues_before
    elements = elements_in(clause, vocab)
    negative = bool(NEGATION.search(clause))
    if RESET.search(clause):
        result.directives.append(Directive(kind=DirectiveKind.CLEAR))
        return
    asks_why = bool(EXPLAIN.search(clause))
    if (asks_why or OVERVIEW.search(clause)) and not operations and not machines:
        result.overview = True
        return
    if asks_why:
        on_machines = [op for op, m in vocab.route.items() if m in {x for x, _ in machines}]
        result.explain.extend(operations or on_machines or list(vocab.route))
        return
    for pattern, objective in OBJECTIVES:
        if pattern.search(clause):
            result.directives.append(Directive(kind=DirectiveKind.OBJECTIVE, value=objective.value))
            return
    if ACCEPT.search(clause) and RISK_WORD.search(clause):
        _accept(machines, operations, result)
        return
    if RELEASE.search(clause) and machines:
        for machine_id, _ in machines:
            for operation_id in _scope(operations):
                result.directives.append(
                    Directive(
                        kind=DirectiveKind.CLEAR, machine_id=machine_id, operation_id=operation_id
                    )
                )
        return
    if RESTORE.search(clause) and operations and not machines and not negative:
        result.directives.extend(
            Directive(kind=DirectiveKind.RESTORE_OPERATION, operation_id=o) for o in operations
        )
        return
    if ELSEWHERE.search(clause) and operations:
        for operation_id in operations:
            current = vocab.route.get(operation_id)
            if current is None:
                result.issues.append(f"{operation_id} сейчас нет в маршруте.")
                continue
            result.directives.append(_forbid(operation_id, current))
        return
    if machines:
        _assign(clause, machines, operations, negative, vocab, result)
        return
    if negative and operations:
        result.directives.extend(
            Directive(kind=DirectiveKind.SKIP_OPERATION, operation_id=o) for o in operations
        )
        return
    if negative and elements:
        result.directives.extend(
            Directive(kind=DirectiveKind.EXCLUDE_ELEMENT, element_id=e) for e in elements
        )
        return
    ambiguous = ambiguous_operations(clause, vocab)
    if ambiguous:
        result.issues.append(
            f"«{clause}»: подходит несколько операций ({', '.join(ambiguous)}), укажите номер."
        )
    elif not known_issue:
        result.issues.append(f"Не понял: «{clause}».")


def _machines(
    clause: str, vocab: Vocabulary, result: Interpretation
) -> list[tuple[str, str | None]]:
    found: list[tuple[str, str | None]] = []
    for machine_id in machines_in(clause):
        if machine_id not in vocab.machines:
            result.issues.append(f"Станка {machine_id} нет в A05_01.")
            continue
        found.append((machine_id, _role(clause, machine_id)))
    return found


def _role(clause: str, machine_id: str) -> str | None:
    pattern = rf"{machine_id[:-2].lower()}\s*-?\s*{machine_id[-2:]}"
    variants = [pattern, pattern.replace("m", "м", 1)] if machine_id.startswith("M") else [pattern]
    for variant in variants:
        match = re.search(variant, clause)
        if match is None:
            continue
        before = clause[max(0, match.start() - 14) : match.start()]
        for regex, role in ROLE_BEFORE:
            if regex.search(before):
                return role
    return None


def _assign(
    clause: str,
    machines: list[tuple[str, str | None]],
    operations: list[str],
    negative: bool,
    vocab: Vocabulary,
    result: Interpretation,
) -> None:
    sources = [m for m, role in machines if role == "from"]
    banned = [m for m, role in machines if role == "neg" or (role is None and negative)]
    targets = [m for m, role in machines if role == "pos" or (role is None and not negative)]
    for machine_id in banned:
        for operation_id in _scope(operations):
            result.directives.append(_forbid(operation_id, machine_id))
    if not targets:
        return
    target = targets[-1]
    moved = operations or [op for op, m in vocab.route.items() if m in sources]
    if not moved:
        ambiguous = ambiguous_operations(clause, vocab)
        hint = f" Подходят: {', '.join(ambiguous)}." if ambiguous else ""
        result.suggestions.extend(f"{op} на {target}" for op in ambiguous)
        result.issues.append(
            f"Для каких операций использовать {target}?{hint} Например: «OP40 на {target}»."
        )
        return
    result.directives.extend(
        Directive(kind=DirectiveKind.PIN_MACHINE, operation_id=o, machine_id=target) for o in moved
    )


def _accept(
    machines: list[tuple[str, str | None]], operations: list[str], result: Interpretation
) -> None:
    if not machines:
        result.issues.append(
            "Укажите станок, риск которого принимаете, например «принимаю риск M01»."
        )
        return
    for machine_id, _ in machines:
        for operation_id in _scope(operations):
            result.directives.append(
                Directive(
                    kind=DirectiveKind.ACCEPT_RISK, operation_id=operation_id, machine_id=machine_id
                )
            )


def _forbid(operation_id: str | None, machine_id: str) -> Directive:
    return Directive(
        kind=DirectiveKind.FORBID_MACHINE, operation_id=operation_id, machine_id=machine_id
    )


def _order(before: str, after: str) -> Directive:
    return Directive(kind=DirectiveKind.ORDER, operation_id=before, other_operation_id=after)


def _scope(operations: list[str]) -> list[str | None]:
    return list(operations) if operations else [None]
