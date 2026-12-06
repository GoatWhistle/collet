from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum

from app.domain.precedence import ENGINEER_SOURCE, Precedence, PrecedenceKind
from app.domain.reference import Catalog

PART_SOURCE = "part"


class RuleKind(StrEnum):
    RULE = "rule"
    NORM = "norm"
    OPERATION = "operation"
    PART = "part"
    ENGINEER = "engineer"
    OTHER = "other"


@dataclass(frozen=True, slots=True, kw_only=True)
class RuleRef:
    kind: RuleKind
    rule_id: str
    title: str
    text: str
    table: str


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationLink:
    before: str
    after: str
    kind: PrecedenceKind
    datum: bool
    reason: str
    rule: RuleRef


def operation_links(edges: Iterable[Precedence], catalog: Catalog) -> tuple[OperationLink, ...]:
    return tuple(
        OperationLink(
            before=e.before,
            after=e.after,
            kind=e.kind,
            datum=e.datum,
            reason=e.reason,
            rule=rule_ref(e.source, catalog),
        )
        for e in edges
    )


def rule_ref(source: str, catalog: Catalog) -> RuleRef:
    rule = next((r for r in catalog.rules if r.rule_id == source), None)
    if rule is not None:
        return RuleRef(
            kind=RuleKind.RULE,
            rule_id=rule.rule_id,
            title=rule.feature_type,
            text=rule.rationale,
            table="RULES",
        )
    norm = next((n for n in catalog.norms if n.norm_id == source), None)
    if norm is not None:
        return RuleRef(
            kind=RuleKind.NORM,
            rule_id=norm.norm_id,
            title=norm.section,
            text=norm.text,
            table="A04",
        )
    operation = next((o for o in catalog.operations if o.operation_id == source), None)
    if operation is not None:
        return RuleRef(
            kind=RuleKind.OPERATION,
            rule_id=operation.operation_id,
            title=operation.name,
            text=operation.note,
            table="A05_02",
        )
    if source == PART_SOURCE:
        return RuleRef(kind=RuleKind.PART, rule_id="", title="", text="", table="")
    if source == ENGINEER_SOURCE:
        return RuleRef(kind=RuleKind.ENGINEER, rule_id="", title="", text="", table="")
    return RuleRef(kind=RuleKind.OTHER, rule_id=source, title="", text="", table="")
