from collections.abc import Mapping
from dataclasses import dataclass

from app.domain.assignment import Constraints
from app.domain.audit import CheckResult
from app.domain.decision import Decision
from app.domain.directive import Directive, DirectiveOutcome, DirectiveSet, directive_set
from app.domain.doubts import geometry_decisions, route_decisions, tie_decisions
from app.domain.element_match import ElementMatch
from app.domain.finding import Draft, Finding
from app.domain.needs import ElementChain, ElementPlan, build_needs
from app.domain.outcome import directive_outcomes
from app.domain.part import Element, PartTask
from app.domain.policy import OrderRule
from app.domain.precedence import Ordering, Precedence, order_needs, precedence
from app.domain.question import Question
from app.domain.reference import Catalog
from app.domain.repair import PlanState, check_summary
from app.domain.report import OperationCard
from app.domain.route import Route
from app.usecase.agents.route import RouteAgent
from app.usecase.agents.transitions import TransitionAgent
from app.usecase.agents.verifier import VerifierAgent
from app.usecase.steplog import StepLog


@dataclass(frozen=True, slots=True, kw_only=True)
class PlanningInput:
    catalog: Catalog
    task: PartTask
    elements: tuple[Element, ...]
    matches: tuple[ElementMatch, ...]
    risks: Mapping[str, float]
    directives: tuple[Directive, ...]
    chains: Mapping[str, tuple[ElementChain, ...]]
    setups: Mapping[str, str]
    part_order: tuple[OrderRule, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class PlanResult:
    route: Route
    cards: tuple[OperationCard, ...]
    elements: tuple[Element, ...]
    findings: tuple[Finding, ...]
    state: PlanState
    checks: tuple[CheckResult, ...]
    decisions: list[Decision]
    outcomes: tuple[DirectiveOutcome, ...]
    questions: tuple[Question, ...]
    answers: dict[str, str]
    links: tuple[Precedence, ...] = ()


class RoutePlanner:
    def __init__(self) -> None:
        self._route = RouteAgent()
        self._transitions = TransitionAgent()
        self._verifier = VerifierAgent()

    def plan(self, data: PlanningInput, log: StepLog) -> PlanResult:
        wanted = directive_set(data.directives)
        plans, plan_questions = self._route.plans(data.elements, data.catalog, data.chains)
        state = PlanState()
        limit = (
            2
            + sum(len(o.machine_ids) for o in data.catalog.operations)
            + sum(len(p.chains) for p in plans)
        )
        kept = tuple(e for e in data.elements if e.element_id not in wanted.excluded)
        draft: Draft | None = None
        findings: tuple[Finding, ...] = ()
        for iteration in range(1, limit + 1):
            (ordering, route, skipped), ms = log.timed(self._routed, data, wanted, plans, state)
            log.add(
                "route",
                ms,
                {
                    "operations": len(route.steps),
                    "blocked": len(route.blocked),
                    "excluded_assignments": len(state.nogoods),
                },
                ("norms", "part_card", "machine_risks", "A05", "directives"),
                ("route",),
                iteration,
            )
            (cards, rejected), ms = log.timed(
                self._transitions.run,
                route,
                data.catalog,
                data.task,
                kept,
                data.matches,
                data.setups,
            )
            draft = Draft(
                ordering=ordering,
                route=route,
                cards=cards,
                rejected=rejected,
                plans=plans,
                chain_choice=dict(state.chain_choice),
                skipped=skipped,
                excluded=wanted.excluded,
            )
            log.add(
                "transitions",
                ms,
                {"cards": len(draft.cards), "returned_to_route": len(draft.rejected)},
                ("route", "A05_03", "A06"),
                ("operation_cards",) if not draft.rejected else ("rejected_assignments",),
                iteration,
            )
            findings, ms = log.timed(
                self._verifier.check, draft, data.catalog, data.task, data.matches
            )
            progressed = self._verifier.repair(findings, state, draft, data.catalog, iteration)
            errors = sum(1 for f in findings if f.severity == "error")
            log.add(
                "verifier",
                ms,
                {"findings": len(findings), "errors": errors, "repairs": len(state.events)},
                ("route", "operation_cards", "directives"),
                ("repair_actions",) if progressed else ("verified_route",),
                iteration,
            )
            if not progressed:
                break
        assert draft is not None
        decisions = [
            *geometry_decisions(
                tuple(p for p in plans if p.element_id not in wanted.excluded), data.matches
            ),
            *route_decisions(draft.route),
            *tie_decisions(draft.route),
        ]
        return PlanResult(
            route=draft.route,
            cards=draft.cards,
            elements=kept,
            findings=findings,
            state=state,
            checks=check_summary(findings, state.events),
            decisions=decisions,
            outcomes=directive_outcomes(
                data.directives,
                draft.route,
                state,
                data.catalog,
                {e.element_id for e in data.elements},
            ),
            questions=(*plan_questions, *self._route.questions(draft.route, data.catalog)),
            answers=_answers(wanted, decisions),
            links=draft.ordering.edges,
        )

    def _routed(
        self,
        data: PlanningInput,
        wanted: DirectiveSet,
        plans: tuple[ElementPlan, ...],
        state: PlanState,
    ) -> tuple[Ordering, Route, frozenset[str]]:
        skipped = frozenset(op for op in wanted.skipped if op not in state.restored)
        dropped_all = ("*", "*") in state.dropped_orders
        orders = [] if dropped_all else [o for o in wanted.orders if o not in state.dropped_orders]
        needs = build_needs(plans, state.chain_choice, wanted.excluded, skipped, data.catalog)
        ordering = order_needs(
            needs,
            precedence(needs, data.catalog, data.part_order, orders),
            data.catalog.policy,
        )
        constraints = Constraints(
            nogoods=dict(state.nogoods),
            forbidden=wanted.forbidden,
            pinned=wanted.pinned,
            objective=wanted.objective,
        )
        route = self._route.plan(ordering.needs, data.catalog, data.task, data.risks, constraints)
        return ordering, route, skipped


def _answers(wanted: DirectiveSet, decisions: list[Decision]) -> dict[str, str]:
    answers = dict(wanted.answers)
    accepted = {machine_id for _, machine_id in wanted.accepted_risk}
    for decision in decisions:
        if decision.topic != "high_risk_no_alternative" or decision.decision_id in answers:
            continue
        if decision.decision_id.removeprefix("risk:") in accepted:
            answers[decision.decision_id] = "accept"
    return answers
