from psycopg import AsyncConnection
from psycopg.rows import DictRow

from app.domain.reference import Machine, Resource

INSERT_MACHINE = """
INSERT INTO machine (machine_id, position, model, equipment_type, cnc_type, available,
    operation_ids, capacity_x_mm, capacity_y_mm, capacity_z_mm, tool_slots, max_spindle_rpm,
    max_feed_mm_min, positioning_limit_mm, constraints, load_pct)
SELECT %s, coalesce(max(position), -1) + 1, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
FROM machine
ON CONFLICT (machine_id) DO NOTHING
RETURNING machine_id
"""
LIST_ON_OPERATIONS = """
UPDATE operation SET machine_ids = array_append(machine_ids, %(machine)s)
WHERE operation_id = ANY(%(operations)s) AND NOT %(machine)s = ANY(machine_ids)
"""
COPY_TOOLING = (
    """
UPDATE resource SET machine_ids = array_append(machine_ids, %(machine)s)
WHERE %(like)s = ANY(machine_ids) AND NOT %(machine)s = ANY(machine_ids)
""",
    """
UPDATE cutting_mode SET machine_ids = array_append(machine_ids, %(machine)s)
WHERE %(like)s = ANY(machine_ids) AND NOT %(machine)s = ANY(machine_ids)
""",
)
SET_AVAILABLE = "UPDATE machine SET available = %s WHERE machine_id = %s RETURNING machine_id"
SET_LOAD = "UPDATE machine SET load_pct = %s WHERE machine_id = %s RETURNING machine_id"
DELETE_MACHINE = "DELETE FROM machine WHERE machine_id = %s RETURNING machine_id"
UNLIST_MACHINE = tuple(
    f"UPDATE {table} SET machine_ids = array_remove(machine_ids, %(machine)s) "
    "WHERE %(machine)s = ANY(machine_ids)"
    for table in ("operation", "resource", "cutting_mode")
)
INSERT_RESOURCE = """
INSERT INTO resource (resource_id, position, category, description, diameter_mm, work_length_mm,
    machine_ids, note)
SELECT %s, coalesce(max(position), -1) + 1, %s, %s, %s, %s, %s, %s
FROM resource
ON CONFLICT (resource_id) DO NOTHING
RETURNING resource_id
"""
DELETE_RESOURCE = "DELETE FROM resource WHERE resource_id = %s RETURNING resource_id"


class PostgresEquipmentRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def add_machine(self, machine: Machine, like_machine_id: str | None) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(
                INSERT_MACHINE,
                (
                    machine.machine_id,
                    machine.model,
                    machine.equipment_type,
                    machine.cnc_type,
                    machine.available,
                    list(machine.operation_ids),
                    *machine.capacity_mm,
                    machine.tool_slots,
                    machine.max_spindle_rpm,
                    machine.max_feed_mm_min,
                    machine.positioning_limit_mm,
                    machine.constraints,
                    machine.load_pct,
                ),
            )
            if await cur.fetchone() is None:
                return False
            names = {"machine": machine.machine_id, "operations": list(machine.operation_ids)}
            await cur.execute(LIST_ON_OPERATIONS, names)
            if like_machine_id is not None:
                for statement in COPY_TOOLING:
                    await cur.execute(statement, {**names, "like": like_machine_id})
        return True

    async def set_available(self, machine_id: str, available: bool) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(SET_AVAILABLE, (available, machine_id))
            return await cur.fetchone() is not None

    async def set_load(self, machine_id: str, load_pct: float) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(SET_LOAD, (load_pct, machine_id))
            return await cur.fetchone() is not None

    async def delete_machine(self, machine_id: str) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(DELETE_MACHINE, (machine_id,))
            if await cur.fetchone() is None:
                return False
            for statement in UNLIST_MACHINE:
                await cur.execute(statement, {"machine": machine_id})
        return True

    async def add_resource(self, resource: Resource) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(
                INSERT_RESOURCE,
                (
                    resource.resource_id,
                    resource.category,
                    resource.description,
                    resource.diameter_mm,
                    resource.work_length_mm,
                    list(resource.machine_ids),
                    resource.note,
                ),
            )
            return await cur.fetchone() is not None

    async def delete_resource(self, resource_id: str) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(DELETE_RESOURCE, (resource_id,))
            return await cur.fetchone() is not None
