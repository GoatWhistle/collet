from app.adapter.casefiles import documents, tables
from app.domain.part import PartTask, Requirement
from app.domain.reference import (
    CuttingMode,
    FeatureRule,
    Machine,
    MachineEvent,
    Norm,
    Operation,
    Reading,
    Resource,
    Transition,
)


class CaseFiles:
    def requirements(self, data: bytes) -> tuple[Requirement, ...]:
        return tables.requirements(data)

    def task(self, data: bytes) -> PartTask:
        return documents.task(data)

    def readings(self, data: bytes) -> tuple[Reading, ...]:
        return tables.readings(data)

    def events(self, data: bytes) -> tuple[MachineEvent, ...]:
        return tables.events(data)

    def availability(self, data: bytes) -> dict[str, bool]:
        return tables.availability(data)

    def machines(self, data: bytes) -> tuple[Machine, ...]:
        return tables.machines(data)

    def operations(self, data: bytes) -> tuple[Operation, ...]:
        return tables.operations(data)

    def transitions(self, data: bytes) -> tuple[Transition, ...]:
        return tables.transitions(data)

    def resources(self, data: bytes) -> tuple[Resource, ...]:
        return tables.resources(data)

    def modes(self, data: bytes) -> tuple[CuttingMode, ...]:
        return tables.modes(data)

    def norms(self, data: bytes) -> tuple[Norm, ...]:
        return documents.norms(data)

    def feature_rules(self, data: bytes) -> tuple[FeatureRule, ...]:
        return tables.feature_rules(data)
