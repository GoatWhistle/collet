from collections.abc import Mapping
from itertools import pairwise

from app.domain.assignment import Constraints
from app.domain.needs import ElementChain, ElementPlan, element_plans
from app.domain.part import Element, PartTask
from app.domain.question import Question
from app.domain.reference import Catalog
from app.domain.route import BlockedOperation, OperationNeed, Route, RouteStep
from app.domain.routing import build_route


class RouteAgent:
    def plans(
        self,
        elements: tuple[Element, ...],
        catalog: Catalog,
        chains: Mapping[str, tuple[ElementChain, ...]],
    ) -> tuple[tuple[ElementPlan, ...], tuple[Question, ...]]:
        return element_plans(elements, catalog, chains)

    def plan(
        self,
        needs: tuple[OperationNeed, ...],
        catalog: Catalog,
        task: PartTask,
        risks: Mapping[str, float],
        constraints: Constraints,
    ) -> Route:
        return build_route(needs, catalog, task, risks, constraints)

    def questions(self, route: Route, catalog: Catalog) -> tuple[Question, ...]:
        return (*_blocked(route.blocked), *_transport(route.steps, catalog.roles.transport))


def _blocked(blocked: tuple[BlockedOperation, ...]) -> list[Question]:
    return [
        Question(
            topic="blocked_operation",
            operation_id=b.operation_id,
            text=f"{b.operation_id} «{b.name}» нельзя назначить: {b.reason}. "
            "Нужна замена оборудования или решение технолога.",
        )
        for b in blocked
    ]


def _transport(steps: tuple[RouteStep, ...], transport: str | None) -> list[Question]:
    result: list[Question] = []
    for before, after in pairwise(steps):
        moved = before.machine_id != after.machine_id
        if moved and "transport" not in (before.kind, after.kind):
            result.append(
                Question(
                    topic="transport_unavailable",
                    operation_id=transport,
                    text=f"Между {before.number} ({before.machine_id}) и {after.number} "
                    f"({after.machine_id}) нет доступного перемещения {transport or ''}. "
                    "Нужно решение о передаче деталей между рабочими местами.",
                )
            )
    return result
