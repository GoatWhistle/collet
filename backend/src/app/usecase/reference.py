from dataclasses import dataclass

from app.domain.errors import ReferenceNotSeeded
from app.domain.reference import Catalog, Reading
from app.usecase.dto import MachineHistory, ReferenceFiles
from app.usecase.interface import CaseFileReader, Logger, UnitOfWorkFactory


@dataclass(frozen=True, slots=True, kw_only=True)
class SeedResult:
    machines: int
    operations: int
    transitions: int
    resources: int
    modes: int
    norms: int
    rules: int
    readings: int
    events: int


class SeedReference:
    def __init__(self, uow: UnitOfWorkFactory, files: CaseFileReader, logger: Logger) -> None:
        self._uow = uow
        self._files = files
        self._logger = logger

    async def execute(self, source: ReferenceFiles) -> SeedResult:
        catalog = Catalog(
            machines=self._files.machines(source.machines),
            operations=self._files.operations(source.operations),
            transitions=self._files.transitions(source.transitions),
            resources=self._files.resources(source.resources),
            modes=self._files.modes(source.modes),
            norms=self._files.norms(source.norms),
            rules=self._files.feature_rules(source.feature_rules),
        )
        readings = self._files.readings(source.readings)
        events = self._files.events(source.events)
        async with self._uow() as uow:
            await uow.reference.replace_catalog(catalog)
            added_readings = await uow.machine_data.add_readings(readings)
            added_events = await uow.machine_data.add_events(events)
            await uow.commit()
        self._logger.info("reference_seeded", readings=added_readings, events=added_events)
        return SeedResult(
            machines=len(catalog.machines),
            operations=len(catalog.operations),
            transitions=len(catalog.transitions),
            resources=len(catalog.resources),
            modes=len(catalog.modes),
            norms=len(catalog.norms),
            rules=len(catalog.rules),
            readings=added_readings,
            events=added_events,
        )


class ReferenceQueries:
    def __init__(self, uow: UnitOfWorkFactory) -> None:
        self._uow = uow

    async def catalog(self) -> Catalog:
        async with self._uow() as uow:
            catalog = await uow.reference.catalog()
        if catalog is None:
            raise ReferenceNotSeeded()
        return catalog

    async def history(self) -> MachineHistory:
        async with self._uow() as uow:
            return await uow.machine_data.history()

    async def readings(self, machine_id: str | None) -> tuple[Reading, ...]:
        history = await self.history()
        return tuple(
            r for r in history.readings if machine_id is None or r.machine_id == machine_id
        )
