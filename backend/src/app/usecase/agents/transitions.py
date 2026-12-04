from app.domain.cards import RejectedStep, operation_cards
from app.domain.part import Element, PartTask
from app.domain.recognition import ElementMatch
from app.domain.reference import Catalog
from app.domain.report import OperationCard
from app.domain.route import Route


class TransitionAgent:
    name = "transitions"

    def run(
        self,
        route: Route,
        catalog: Catalog,
        task: PartTask,
        elements: tuple[Element, ...],
        matches: tuple[ElementMatch, ...],
    ) -> tuple[tuple[OperationCard, ...], tuple[RejectedStep, ...]]:
        return operation_cards(route, catalog, task, elements, matches)
