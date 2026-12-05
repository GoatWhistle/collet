from app.domain.decision import Decision, Option
from app.domain.directive import Directive, DirectiveKind
from app.domain.errors import DecisionNotFound
from app.domain.reasons import because
from app.usecase.dialog_reply import describe, items
from app.usecase.directive_json import directives_from_json
from app.usecase.dto import JsonObject
from app.usecase.report_json import to_json


def outcomes_for(directives: list[Directive], report: JsonObject) -> list[JsonObject]:
    stored = items(report, "directives")
    result: list[JsonObject] = []
    for directive in directives:
        if directive.kind is DirectiveKind.CLEAR:
            result.append(
                {
                    "text": describe(directive),
                    "status": "applied",
                    "reason": to_json(because("applied", text="")),
                }
            )
            continue
        match = next(
            (o for o in stored if directives_from_json([o.get("directive")])[:1] == (directive,)),
            None,
        )
        status = str(match.get("status")) if match else "unused"
        reason = match.get("reason") if match else to_json(because("superseded"))
        result.append({"text": describe(directive), "status": status, "reason": reason})
    return result


def decision_in(report: JsonObject, decision_id: str) -> Decision:
    for raw in items(report, "decisions"):
        if raw.get("decision_id") != decision_id:
            continue
        options = tuple(
            Option(
                option_id=str(o.get("option_id")),
                label=str(o.get("label")),
                directives=directives_from_json(o.get("directives")),
                recommended=bool(o.get("recommended")),
            )
            for o in items(raw, "options")
        )
        return Decision(
            decision_id=decision_id,
            topic=str(raw.get("topic")),
            stage=str(raw.get("stage")),
            question=str(raw.get("question")),
            options=options,
        )
    raise DecisionNotFound()
