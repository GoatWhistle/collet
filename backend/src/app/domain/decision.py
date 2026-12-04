from collections.abc import Mapping
from dataclasses import dataclass, replace

from app.domain.directive import Directive, DirectiveKind

ENGINEER_REASONS = ("pinned_by_engineer", "forbidden_by_engineer")
TIE = 1e-9


@dataclass(frozen=True, slots=True, kw_only=True)
class Option:
    option_id: str
    label: str
    directives: tuple[Directive, ...]
    recommended: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class Decision:
    decision_id: str
    topic: str
    stage: str
    question: str
    options: tuple[Option, ...]
    blocking: bool = True
    chosen: str | None = None
    chosen_by: str | None = None

    @property
    def pending(self) -> bool:
        return self.chosen is None

    def option(self, option_id: str) -> Option | None:
        return next((o for o in self.options if o.option_id == option_id), None)

    @property
    def recommended(self) -> Option:
        return next((o for o in self.options if o.recommended), self.options[0])


def resolve(
    decisions: list[Decision], answers: Mapping[str, str], interactive: bool
) -> tuple[Decision, ...]:
    resolved: list[Decision] = []
    for decision in decisions:
        answer = answers.get(decision.decision_id)
        if answer is not None and decision.option(answer) is not None:
            resolved.append(replace(decision, chosen=answer, chosen_by="engineer"))
        elif interactive and decision.blocking:
            resolved.append(decision)
        else:
            resolved.append(
                replace(decision, chosen=decision.recommended.option_id, chosen_by="default")
            )
    return tuple(resolved)


def answer_directives(decision: Decision, option: Option) -> tuple[Directive, ...]:
    marker = Directive(
        kind=DirectiveKind.ANSWER,
        value=decision.decision_id,
        note=option.option_id,
        origin="decision",
    )
    return (*option.directives, marker)


def pin(operation_id: str, machine_id: str) -> Directive:
    return Directive(
        kind=DirectiveKind.PIN_MACHINE,
        operation_id=operation_id,
        machine_id=machine_id,
        origin="decision",
    )
