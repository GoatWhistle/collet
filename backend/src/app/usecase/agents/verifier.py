from app.domain.element_match import ElementMatch
from app.domain.finding import Draft, Finding
from app.domain.part import PartTask
from app.domain.reference import Catalog
from app.domain.repair import PlanState, apply_repairs
from app.domain.verification import verify


class VerifierAgent:
    name = "verifier"

    def check(
        self, draft: Draft, catalog: Catalog, task: PartTask, matches: tuple[ElementMatch, ...]
    ) -> tuple[Finding, ...]:
        return verify(draft, catalog, task, matches)

    def repair(
        self,
        findings: tuple[Finding, ...],
        state: PlanState,
        draft: Draft,
        catalog: Catalog,
        iteration: int,
    ) -> bool:
        return apply_repairs(findings, state, draft.plans, catalog, iteration)
