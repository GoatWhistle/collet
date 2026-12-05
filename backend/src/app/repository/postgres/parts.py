from collections.abc import Sequence

from psycopg import AsyncConnection
from psycopg.rows import DictRow

from app.usecase.dto import NewPart, PartFiles, PartSummary

SUMMARY_COLUMNS = """
SELECT p.part_id, p.designation, p.name, p.material, p.source, p.created_at, p.step_name,
    p.task IS NOT NULL AS has_task, p.size_x_mm, p.size_y_mm, p.size_z_mm, p.element_count,
    (SELECT count(*) FROM run r WHERE r.stored_part_id = p.part_id) AS run_count
FROM part p
"""
SELECT_SUMMARIES = (
    SUMMARY_COLUMNS
    + """
ORDER BY p.source = 'upload', CASE WHEN p.source = 'case' THEN p.part_id END,
    p.created_at DESC, p.part_id DESC
"""
)
SELECT_SUMMARY = SUMMARY_COLUMNS + "WHERE p.part_id = %s"
SELECT_FILES = """
SELECT part_id, source, step_name, step_text, requirements, task FROM part WHERE part_id = %s
"""
INSERT_PART = """
INSERT INTO part (part_id, designation, name, material, source, created_at, step_name, step_text,
    requirements, task, size_x_mm, size_y_mm, size_z_mm, element_count)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
"""
INSERT_OR_SKIP = INSERT_PART + "ON CONFLICT (part_id) DO NOTHING RETURNING part_id"
UPSERT_PART = (
    INSERT_PART
    + """
ON CONFLICT (part_id) DO UPDATE SET designation = EXCLUDED.designation, name = EXCLUDED.name,
    material = EXCLUDED.material, source = EXCLUDED.source, created_at = EXCLUDED.created_at,
    step_name = EXCLUDED.step_name, step_text = EXCLUDED.step_text,
    requirements = EXCLUDED.requirements, task = EXCLUDED.task, size_x_mm = EXCLUDED.size_x_mm,
    size_y_mm = EXCLUDED.size_y_mm, size_z_mm = EXCLUDED.size_z_mm,
    element_count = EXCLUDED.element_count
"""
)
DELETE_STALE_CASE_PARTS = "DELETE FROM part WHERE source = 'case' AND NOT part_id = ANY(%s)"
DELETE_PART = "DELETE FROM part WHERE part_id = %s RETURNING part_id"


class PostgresPartRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def summaries(self) -> list[PartSummary]:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_SUMMARIES)
            rows = await cur.fetchall()
        return [_summary(r) for r in rows]

    async def get(self, part_id: str) -> PartSummary | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_SUMMARY, (part_id,))
            row = await cur.fetchone()
        return _summary(row) if row is not None else None

    async def files(self, part_id: str) -> PartFiles | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_FILES, (part_id,))
            row = await cur.fetchone()
        if row is None:
            return None
        return PartFiles(
            part_id=row["part_id"],
            source=row["source"],
            step_name=row["step_name"],
            step_text=row["step_text"],
            requirements=bytes(row["requirements"]),
            task=bytes(row["task"]) if row["task"] is not None else None,
        )

    async def add(self, part: NewPart) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(INSERT_OR_SKIP, _values(part))
            return await cur.fetchone() is not None

    async def replace_case_parts(self, parts: Sequence[NewPart]) -> None:
        async with self._db.cursor() as cur:
            await cur.execute(DELETE_STALE_CASE_PARTS, ([p.files.part_id for p in parts],))
            await cur.executemany(UPSERT_PART, [_values(p) for p in parts])

    async def delete(self, part_id: str) -> bool:
        async with self._db.cursor() as cur:
            await cur.execute(DELETE_PART, (part_id,))
            return await cur.fetchone() is not None


def _values(part: NewPart) -> tuple[object, ...]:
    files = part.files
    return (
        files.part_id,
        part.designation,
        part.name,
        part.material,
        files.source,
        part.created_at,
        files.step_name,
        files.step_text,
        files.requirements,
        files.task,
        *part.size_mm,
        part.element_count,
    )


def _summary(r: DictRow) -> PartSummary:
    size = (r["size_x_mm"], r["size_y_mm"], r["size_z_mm"])
    return PartSummary(
        part_id=r["part_id"],
        designation=r["designation"],
        name=r["name"],
        material=r["material"],
        source=r["source"],
        created_at=r["created_at"],
        step_name=r["step_name"],
        has_task=r["has_task"],
        size_mm=None if any(v is None for v in size) else size,
        element_count=r["element_count"],
        run_count=r["run_count"],
    )
