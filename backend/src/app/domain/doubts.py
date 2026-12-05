from app.domain.decision import Decision, Option, pin
from app.domain.directive import Directive, DirectiveKind
from app.domain.element_match import ElementMatch, MatchStatus
from app.domain.forecast import HIGH_FROM, MEDIUM_FROM
from app.domain.needs import ElementPlan
from app.domain.route import Candidate, Route, RouteStep

ENGINEER_REASONS = ("pinned_by_engineer_to", "forbidden_by_engineer")
TIE = 1e-9


def geometry_decisions(
    plans: tuple[ElementPlan, ...], matches: tuple[ElementMatch, ...]
) -> list[Decision]:
    planned = {p.element_id: p for p in plans}
    result: list[Decision] = []
    for match in matches:
        if match.element_id not in planned or match.status is MatchStatus.MATCHED:
            continue
        found = "не найден в STEP" if match.status is MatchStatus.MISSING else "расходится с STEP"
        result.append(
            _keep_or_exclude(
                f"geometry:{match.element_id}",
                "geometry_doubt",
                f"{match.element_id} {found} ({match.evidence}). Строить обработку по A02 "
                "или исключить элемент из маршрута?",
                match.element_id,
                "Обрабатывать по A02",
            )
        )
    for plan in plans:
        if plan.without_shop_rule:
            operations = "|".join(plan.chains[0].operation_ids)
            result.append(
                _keep_or_exclude(
                    f"rule:{plan.element_id}",
                    "rule_doubt",
                    f"{plan.element_id} ({plan.feature_type}): нет правила в feature_rule, "
                    f"операции {operations} выбрал агент ({plan.chains[0].reason}). Подтвердить?",
                    plan.element_id,
                    f"Подтвердить {operations}",
                )
            )
    return result


def route_decisions(route: Route) -> list[Decision]:
    result: list[Decision] = []
    exposed: dict[str, list[tuple[RouteStep, float]]] = {}
    for step in route.steps:
        if step.kind != "machining":
            continue
        chosen = next((c for c in step.candidates if c.machine_id == step.machine_id), None)
        if chosen is None or chosen.risk is None or chosen.risk < MEDIUM_FROM:
            continue
        safer = [c for c in _open(step) if c.risk is not None and c.risk < chosen.risk]
        if safer:
            result.append(_tradeoff(step, chosen, safer))
        elif chosen.risk >= HIGH_FROM:
            exposed.setdefault(step.machine_id, []).append((step, chosen.risk))
    result.extend(_high_risk(machine_id, steps) for machine_id, steps in exposed.items())
    return result


def tie_decisions(route: Route) -> list[Decision]:
    tied: dict[str, list[RouteStep]] = {}
    for step in route.steps:
        if step.kind != "machining":
            continue
        for candidate in step.candidates:
            delta = candidate.cost_delta
            other = candidate.eligible and candidate.machine_id != step.machine_id
            if other and delta is not None and delta < TIE:
                tied.setdefault(candidate.machine_id, []).append(step)
    result: list[Decision] = []
    for machine_id, steps in tied.items():
        operations = ", ".join(s.operation_id for s in steps)
        current = ", ".join(dict.fromkeys(s.machine_id for s in steps))
        result.append(
            Decision(
                decision_id=f"tie:{machine_id}",
                topic="equal_alternatives",
                stage="route",
                question=f"{operations}: {machine_id} равноценен {current} по риску и числу "
                "смен рабочего места. Выбран станок, стоящий раньше в A05_01.",
                options=(
                    Option(
                        option_id="keep",
                        label=f"Оставить {current}",
                        directives=(),
                        recommended=True,
                    ),
                    Option(
                        option_id=f"move:{machine_id}",
                        label=f"Перенести {operations} на {machine_id}",
                        directives=tuple(pin(s.operation_id, machine_id) for s in steps),
                        recommended=False,
                    ),
                ),
                blocking=False,
            )
        )
    return result


def _open(step: RouteStep) -> list[Candidate]:
    return [
        c
        for c in step.candidates
        if c.machine_id != step.machine_id
        and (
            c.eligible
            or (c.rejected_because is not None and c.rejected_because.code in ENGINEER_REASONS)
        )
    ]


def _tradeoff(step: RouteStep, chosen: Candidate, safer: list[Candidate]) -> Decision:
    keep = Option(
        option_id=f"keep:{step.machine_id}",
        label=f"Оставить {step.machine_id} (риск {chosen.risk:.2f}, меньше переустановов)",
        directives=(pin(step.operation_id, step.machine_id),),
        recommended=True,
    )
    moves = tuple(
        Option(
            option_id=f"move:{c.machine_id}",
            label=f"Перенести на {c.machine_id} (риск {c.risk:.2f})",
            directives=(pin(step.operation_id, c.machine_id),),
            recommended=False,
        )
        for c in safer
    )
    return Decision(
        decision_id=f"tradeoff:{step.operation_id}",
        topic="risk_tradeoff",
        stage="route",
        question=f"{step.operation_id} «{step.name}»: на {step.machine_id} повышенный риск отказа "
        f"{chosen.risk:.2f}. Есть станок с меньшим риском, но с лишней сменой рабочего места.",
        options=(keep, *moves),
    )


def _high_risk(machine_id: str, steps: list[tuple[RouteStep, float]]) -> Decision:
    risk = max(r for _, r in steps)
    operations = ", ".join(s.operation_id for s, _ in steps)
    accept = Option(
        option_id="accept",
        label=f"Принять риск {risk:.2f} и оставить {operations} на {machine_id}",
        directives=(
            Directive(kind=DirectiveKind.ACCEPT_RISK, machine_id=machine_id, origin="decision"),
        ),
        recommended=True,
    )
    hold = Option(
        option_id="hold",
        label=f"Не назначать {machine_id} до обслуживания: {operations} останутся без станка",
        directives=(
            Directive(kind=DirectiveKind.FORBID_MACHINE, machine_id=machine_id, origin="decision"),
        ),
        recommended=False,
    )
    return Decision(
        decision_id=f"risk:{machine_id}",
        topic="high_risk_no_alternative",
        stage="route",
        question=f"{operations}: применим только {machine_id}, а его риск отказа за горизонт "
        f"задания высокий ({risk:.2f}). Другого доступного станка для этих операций нет.",
        options=(accept, hold),
    )


def _keep_or_exclude(
    decision_id: str, topic: str, question: str, element_id: str, keep_label: str
) -> Decision:
    return Decision(
        decision_id=decision_id,
        topic=topic,
        stage="geometry",
        question=question,
        options=(
            Option(option_id="keep", label=keep_label, directives=(), recommended=True),
            Option(
                option_id="exclude",
                label="Исключить элемент из маршрута",
                directives=(
                    Directive(
                        kind=DirectiveKind.EXCLUDE_ELEMENT, element_id=element_id, origin="decision"
                    ),
                ),
                recommended=False,
            ),
        ),
    )
