from app.domain.decision import Decision
from app.domain.finding import Repair, Severity
from app.domain.question import Question
from app.domain.reference import Catalog
from app.usecase.planner import PlanResult

NOGOOD_CHECKS = ("transitions", "magazine", "modes")


def unknown_machines(catalog: Catalog, availability: dict[str, bool]) -> list[Question]:
    known = {m.machine_id for m in catalog.machines}
    return [
        Question(
            topic="availability_unknown_machine",
            operation_id=None,
            text=f"В данных о доступности указан {machine_id}, которого нет в A05_01. "
            "Изменение не применено.",
        )
        for machine_id in availability
        if machine_id not in known
    ]


def verification_questions(planned: PlanResult) -> list[Question]:
    questions = [
        Question(
            topic="returned_by_transitions",
            operation_id=event.operation_id,
            text=f"{event.operation_id} на {event.machine_id} отклонена при проверке: "
            f"{event.problem}. Найдена замена или операция заблокирована.",
        )
        for event in planned.state.events
        if event.check in NOGOOD_CHECKS
    ]
    for finding in planned.findings:
        if finding.severity is Severity.ERROR and finding.repair is Repair.NONE:
            questions.append(
                Question(
                    topic=f"check_{finding.check}",
                    operation_id=finding.operation_id,
                    text=f"Проверка «{finding.check}» не пройдена: {finding.detail}. "
                    "Автоматической альтернативы нет, нужно решение технолога.",
                )
            )
    blocked_bases = [
        f for f in planned.findings if f.check == "prerequisites" and f.severity is Severity.WARNING
    ]
    for producer in dict.fromkeys(f.other_operation_id for f in blocked_bases):
        dependent = ", ".join(
            dict.fromkeys(
                f.operation_id or "" for f in blocked_bases if f.other_operation_id == producer
            )
        )
        questions.append(
            Question(
                topic="base_operation_blocked",
                operation_id=producer,
                text=f"{producer} без станка, а {dependent} базируются на поверхностях, которые "
                f"она даёт. Эти операции можно выполнить только после {producer}: маршрут "
                "неполный, нужна замена оборудования для базовой операции.",
            )
        )
    return questions


def defaulted_questions(decisions: tuple[Decision, ...]) -> list[Question]:
    return [
        Question(
            topic=d.topic,
            operation_id=None,
            text=f"{d.question} Принято по умолчанию: {d.recommended.label}.",
        )
        for d in decisions
        if d.chosen_by == "default" and d.blocking
    ]
