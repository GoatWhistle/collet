from psycopg import AsyncConnection
from psycopg.rows import DictRow

from app.domain.reference import Catalog, Norm
from app.repository.postgres.reference_rows import (
    machine_row,
    mode_row,
    operation_row,
    resource_row,
    rule_row,
    transition_row,
)

CLEAR = (
    "DELETE FROM machine",
    "DELETE FROM operation",
    "DELETE FROM transition",
    "DELETE FROM resource",
    "DELETE FROM cutting_mode",
    "DELETE FROM norm",
    "DELETE FROM feature_rule",
)
INSERT_MACHINE = """
INSERT INTO machine (machine_id, position, model, equipment_type, cnc_type, available,
    operation_ids, capacity_x_mm, capacity_y_mm, capacity_z_mm, tool_slots, max_spindle_rpm,
    max_feed_mm_min, positioning_limit_mm, constraints)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
"""
INSERT_OPERATION = """
INSERT INTO operation (operation_id, position, name, method, machine_ids, transition_ids, control,
    measurement_ids, setup_min, piece_min, note)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
"""
INSERT_TRANSITION = """
INSERT INTO transition (transition_id, position, operation_id, action, tool_id, fixture_ids,
    cutting_mode_id)
VALUES (%s, %s, %s, %s, %s, %s, %s)
"""
INSERT_RESOURCE = """
INSERT INTO resource (resource_id, position, category, description, diameter_mm, work_length_mm,
    machine_ids, note)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
"""
INSERT_MODE = """
INSERT INTO cutting_mode (cutting_mode_id, position, material, tool_id, machine_ids, rpm_min,
    rpm_max, feed_min, feed_max, depth_min, depth_max, note)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
"""
INSERT_NORM = "INSERT INTO norm (norm_id, position, section, body) VALUES (%s, %s, %s, %s)"
INSERT_RULE = """
INSERT INTO feature_rule (rule_id, position, feature_type, precision_only, operation_ids, rationale)
VALUES (%s, %s, %s, %s, %s, %s)
"""
SELECT_MACHINES = """
SELECT machine_id, model, equipment_type, cnc_type, available, operation_ids, capacity_x_mm,
    capacity_y_mm, capacity_z_mm, tool_slots, max_spindle_rpm, max_feed_mm_min,
    positioning_limit_mm, constraints
FROM machine ORDER BY position
"""
SELECT_OPERATIONS = """
SELECT operation_id, name, method, machine_ids, transition_ids, control, measurement_ids,
    setup_min, piece_min, note
FROM operation ORDER BY position
"""
SELECT_TRANSITIONS = """
SELECT transition_id, operation_id, action, tool_id, fixture_ids, cutting_mode_id
FROM transition ORDER BY position
"""
SELECT_RESOURCES = """
SELECT resource_id, category, description, diameter_mm, work_length_mm, machine_ids, note
FROM resource ORDER BY position
"""
SELECT_MODES = """
SELECT cutting_mode_id, material, tool_id, machine_ids, rpm_min, rpm_max, feed_min, feed_max,
    depth_min, depth_max, note
FROM cutting_mode ORDER BY position
"""
SELECT_NORMS = "SELECT norm_id, section, body FROM norm ORDER BY position"
SELECT_RULES = """
SELECT rule_id, feature_type, precision_only, operation_ids, rationale
FROM feature_rule ORDER BY position
"""


class PostgresReferenceRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def replace_catalog(self, catalog: Catalog) -> None:
        async with self._db.cursor() as cur:
            for statement in CLEAR:
                await cur.execute(statement)
            await cur.executemany(
                INSERT_MACHINE,
                [
                    (
                        m.machine_id,
                        i,
                        m.model,
                        m.equipment_type,
                        m.cnc_type,
                        m.available,
                        list(m.operation_ids),
                        *m.capacity_mm,
                        m.tool_slots,
                        m.max_spindle_rpm,
                        m.max_feed_mm_min,
                        m.positioning_limit_mm,
                        m.constraints,
                    )
                    for i, m in enumerate(catalog.machines)
                ],
            )
            await cur.executemany(
                INSERT_OPERATION,
                [
                    (
                        o.operation_id,
                        i,
                        o.name,
                        o.method,
                        list(o.machine_ids),
                        list(o.transition_ids),
                        o.control,
                        list(o.measurement_ids),
                        o.setup_min,
                        o.piece_min,
                        o.note,
                    )
                    for i, o in enumerate(catalog.operations)
                ],
            )
            await cur.executemany(
                INSERT_TRANSITION,
                [
                    (
                        t.transition_id,
                        i,
                        t.operation_id,
                        t.action,
                        t.tool_id,
                        list(t.fixture_ids),
                        t.cutting_mode_id,
                    )
                    for i, t in enumerate(catalog.transitions)
                ],
            )
            await cur.executemany(
                INSERT_RESOURCE,
                [
                    (
                        r.resource_id,
                        i,
                        r.category,
                        r.description,
                        r.diameter_mm,
                        r.work_length_mm,
                        list(r.machine_ids),
                        r.note,
                    )
                    for i, r in enumerate(catalog.resources)
                ],
            )
            await cur.executemany(
                INSERT_MODE,
                [
                    (
                        m.cutting_mode_id,
                        i,
                        m.material,
                        m.tool_id,
                        list(m.machine_ids),
                        *m.rpm,
                        *m.feed,
                        *(m.depth or (None, None)),
                        m.note,
                    )
                    for i, m in enumerate(catalog.modes)
                ],
            )
            await cur.executemany(
                INSERT_NORM,
                [(n.norm_id, i, n.section, n.text) for i, n in enumerate(catalog.norms)],
            )
            await cur.executemany(
                INSERT_RULE,
                [
                    (
                        r.rule_id,
                        i,
                        r.feature_type,
                        r.precision_only,
                        list(r.operation_ids),
                        r.rationale,
                    )
                    for i, r in enumerate(catalog.rules)
                ],
            )

    async def catalog(self) -> Catalog | None:
        machines = await self._all(SELECT_MACHINES)
        if not machines:
            return None
        return Catalog(
            machines=tuple(machine_row(r) for r in machines),
            operations=tuple(operation_row(r) for r in await self._all(SELECT_OPERATIONS)),
            transitions=tuple(transition_row(r) for r in await self._all(SELECT_TRANSITIONS)),
            resources=tuple(resource_row(r) for r in await self._all(SELECT_RESOURCES)),
            modes=tuple(mode_row(r) for r in await self._all(SELECT_MODES)),
            norms=tuple(
                Norm(norm_id=r["norm_id"], section=r["section"], text=r["body"])
                for r in await self._all(SELECT_NORMS)
            ),
            rules=tuple(rule_row(r) for r in await self._all(SELECT_RULES)),
        )

    async def _all(self, query: str) -> list[DictRow]:
        async with self._db.cursor() as cur:
            await cur.execute(query)
            return await cur.fetchall()
