from dataclasses import dataclass

from app.domain.reference import Catalog


@dataclass(frozen=True, slots=True, kw_only=True)
class Vocabulary:
    operations: dict[str, str]
    machines: tuple[str, ...]
    elements: tuple[str, ...]
    route: dict[str, str]


def vocabulary(
    catalog: Catalog,
    elements: tuple[str, ...],
    route: tuple[tuple[str, str, str], ...],
) -> Vocabulary:
    return Vocabulary(
        operations={o.operation_id: o.name for o in catalog.operations},
        machines=tuple(m.machine_id for m in catalog.machines),
        elements=elements,
        route={operation_id: machine_id for _, operation_id, machine_id in route},
    )
