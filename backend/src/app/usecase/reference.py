from dataclasses import dataclass, replace
from enum import StrEnum

from app.domain.errors import ReferenceNotSeeded
from app.domain.policy import PolicySources
from app.domain.reference import Catalog, Reading
from app.usecase.dto import MachineHistory, ReferenceFiles
from app.usecase.equipment_kinds import EquipmentClassifier
from app.usecase.interface import CaseFileReader, Clock, Logger, UnitOfWorkFactory
from app.usecase.shop_policy import ShopPolicyReader

NORMS_NAME = "A04"
RULES_NAME = "feature_rules"


class RuleBook(StrEnum):
    NORMS = "norms"
    RULES = "rules"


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
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        files: CaseFileReader,
        policy: ShopPolicyReader,
        equipment: EquipmentClassifier,
        clock: Clock,
        logger: Logger,
    ) -> None:
        self._uow = uow
        self._files = files
        self._policy = policy
        self._equipment = equipment
        self._clock = clock
        self._logger = logger

    async def execute(self, source: ReferenceFiles) -> SeedResult:
        base = Catalog(
            machines=self._files.machines(source.machines),
            operations=self._files.operations(source.operations),
            transitions=self._files.transitions(source.transitions),
            resources=self._files.resources(source.resources),
            modes=self._files.modes(source.modes),
            norms=(),
            rules=(),
        )
        sources = PolicySources(
            norms_name=NORMS_NAME,
            norms_text=self._files.document_text(source.norms),
            rules_name=RULES_NAME,
            rules_text=self._files.document_text(source.feature_rules),
        )
        parsed = (await self._policy.read(base, sources)).catalog
        catalog = replace(parsed, policy=await self._equipment.classify(parsed))
        readings = self._files.readings(source.readings)
        events = self._files.events(source.events)
        async with self._uow() as uow:
            await uow.reference.replace_catalog(catalog, sources, self._clock())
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


class ShopRulesEditor:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        files: CaseFileReader,
        policy: ShopPolicyReader,
        clock: Clock,
    ) -> None:
        self._uow = uow
        self._files = files
        self._policy = policy
        self._clock = clock

    async def replace(self, kind: RuleBook, name: str, data: bytes) -> Catalog:
        async with self._uow() as uow:
            catalog = await uow.reference.catalog()
            current = await uow.reference.policy_sources()
        if catalog is None or current is None:
            raise ReferenceNotSeeded()
        text = self._files.document_text(data)
        sources = (
            replace(current, norms_name=name, norms_text=text)
            if kind is RuleBook.NORMS
            else replace(current, rules_name=name, rules_text=text)
        )
        read = (await self._policy.read(catalog, sources)).catalog
        parsed = replace(
            read,
            policy=replace(
                read.policy, machines=catalog.policy.machines, tools=catalog.policy.tools
            ),
        )
        async with self._uow() as uow:
            await uow.reference.replace_shop_rules(parsed, sources, self._clock())
            await uow.commit()
        return parsed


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
