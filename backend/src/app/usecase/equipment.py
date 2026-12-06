from app.domain.errors import (
    InvalidEquipmentId,
    MachineExists,
    MachineNotFound,
    OperationNotFound,
    ReferenceNotSeeded,
    ResourceExists,
    ResourceNotFound,
    UnknownMachine,
)
from app.domain.reference import Catalog, Machine, Resource, clamp_load, is_equipment_id
from app.usecase.equipment_kinds import EquipmentClassifier
from app.usecase.interface import UnitOfWork, UnitOfWorkFactory


class EquipmentEditor:
    def __init__(self, uow: UnitOfWorkFactory, classifier: EquipmentClassifier) -> None:
        self._uow = uow
        self._classifier = classifier

    async def _classify(self) -> None:
        async with self._uow() as uow:
            catalog = await _catalog(uow)
        policy = await self._classifier.classify(catalog)
        async with self._uow() as uow:
            await uow.reference.save_policy(policy)
            await uow.commit()

    async def add_machine(self, machine: Machine, like_machine_id: str | None) -> Machine:
        if not is_equipment_id(machine.machine_id):
            raise InvalidEquipmentId()
        async with self._uow() as uow:
            catalog = await _catalog(uow)
            if catalog.machine(machine.machine_id) is not None:
                raise MachineExists()
            known = {o.operation_id for o in catalog.operations}
            unknown = sorted(set(machine.operation_ids) - known)
            if unknown:
                raise OperationNotFound(f"Operation not found: {', '.join(unknown)}")
            if like_machine_id is not None and catalog.machine(like_machine_id) is None:
                raise UnknownMachine(f"Machine not found: {like_machine_id}")
            if not await uow.equipment.add_machine(machine, like_machine_id):
                raise MachineExists()
            await uow.commit()
        await self._classify()
        return machine

    async def update_machine(
        self, machine_id: str, available: bool | None, load_pct: float | None
    ) -> Machine:
        async with self._uow() as uow:
            found = True
            if available is not None:
                found = await uow.equipment.set_available(machine_id, available)
            if found and load_pct is not None:
                found = await uow.equipment.set_load(machine_id, clamp_load(load_pct))
            if not found:
                raise MachineNotFound()
            machine = (await _catalog(uow)).machine(machine_id)
            await uow.commit()
        if machine is None:
            raise MachineNotFound()
        return machine

    async def delete_machine(self, machine_id: str) -> None:
        async with self._uow() as uow:
            if not await uow.equipment.delete_machine(machine_id):
                raise MachineNotFound()
            await uow.commit()

    async def add_resource(self, resource: Resource) -> Resource:
        if not is_equipment_id(resource.resource_id):
            raise InvalidEquipmentId()
        async with self._uow() as uow:
            catalog = await _catalog(uow)
            if catalog.resource(resource.resource_id) is not None:
                raise ResourceExists()
            known = {m.machine_id for m in catalog.machines}
            unknown = sorted(set(resource.machine_ids) - known)
            if unknown:
                raise UnknownMachine(f"Machine not found: {', '.join(unknown)}")
            if not await uow.equipment.add_resource(resource):
                raise ResourceExists()
            await uow.commit()
        await self._classify()
        return resource

    async def delete_resource(self, resource_id: str) -> None:
        async with self._uow() as uow:
            if not await uow.equipment.delete_resource(resource_id):
                raise ResourceNotFound()
            await uow.commit()


async def _catalog(uow: UnitOfWork) -> Catalog:
    catalog = await uow.reference.catalog()
    if catalog is None:
        raise ReferenceNotSeeded()
    return catalog
