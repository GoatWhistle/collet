from collections.abc import Sequence

from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg.types.json import Jsonb

from app.usecase.directive_json import directives_from_json, directives_to_json
from app.usecase.dto import DocumentFile, DocumentInfo, JsonObject, RunInputs, RunRecord, RunSummary

INSERT_RUN = """
INSERT INTO run (run_id, parent_run_id, created_at, part_id, source, step_name, step_text,
    requirements, task, readings, availability, load, report, status, mode, directives,
    stored_part_id)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
"""
UPDATE_RUN = """
UPDATE run SET created_at = %s, report = %s, status = %s, mode = %s, directives = %s
WHERE run_id = %s
"""
DELETE_DOCUMENTS = "DELETE FROM run_document WHERE run_id = %s"
SELECT_LINEAGE = """
WITH RECURSIVE lineage AS (
    SELECT run_id, parent_run_id, 0 AS depth FROM run WHERE run_id = %s
    UNION ALL
    SELECT r.run_id, r.parent_run_id, l.depth + 1
    FROM run r JOIN lineage l ON r.run_id = l.parent_run_id
)
SELECT run_id FROM lineage ORDER BY depth DESC
"""
INSERT_DOCUMENT = """
INSERT INTO run_document (run_id, kind, filename, media_type, content)
VALUES (%s, %s, %s, %s, %s)
"""
SELECT_RUN = """
SELECT run_id, parent_run_id, created_at, part_id, source, step_name, step_text, requirements,
    task, readings, availability, load, report, status, mode, directives, stored_part_id
FROM run WHERE run_id = %s
"""
SELECT_REPORT = "SELECT report FROM run WHERE run_id = %s"
SELECT_RECENT = """
SELECT run_id, parent_run_id, created_at, part_id, source, status, stored_part_id,
    jsonb_array_length(report -> 'steps') AS step_count,
    jsonb_array_length(report -> 'blocked') AS blocked_count,
    jsonb_array_length(report -> 'questions') AS question_count
FROM run ORDER BY created_at DESC, run_id DESC LIMIT %s
"""
SELECT_DOCUMENTS = """
SELECT kind, filename, media_type, octet_length(content) AS size_bytes
FROM run_document WHERE run_id = %s ORDER BY kind
"""
SELECT_DOCUMENT = """
SELECT kind, filename, media_type, content FROM run_document WHERE run_id = %s AND kind = %s
"""


class PostgresRunRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def save(self, record: RunRecord, documents: Sequence[DocumentFile]) -> None:
        inputs = record.inputs
        async with self._db.cursor() as cur:
            await cur.execute(
                INSERT_RUN,
                (
                    record.run_id,
                    record.parent_run_id,
                    record.created_at,
                    record.part_id,
                    inputs.source,
                    inputs.step_name,
                    inputs.step_text,
                    inputs.requirements,
                    inputs.task,
                    inputs.readings,
                    Jsonb(inputs.availability),
                    Jsonb(inputs.load),
                    Jsonb(record.report),
                    record.status,
                    inputs.mode,
                    Jsonb(directives_to_json(inputs.directives)),
                    inputs.stored_part_id,
                ),
            )
            await cur.executemany(
                INSERT_DOCUMENT,
                [(record.run_id, d.kind, d.filename, d.media_type, d.content) for d in documents],
            )

    async def replace(self, record: RunRecord, documents: Sequence[DocumentFile]) -> None:
        inputs = record.inputs
        async with self._db.cursor() as cur:
            await cur.execute(
                UPDATE_RUN,
                (
                    record.created_at,
                    Jsonb(record.report),
                    record.status,
                    inputs.mode,
                    Jsonb(directives_to_json(inputs.directives)),
                    record.run_id,
                ),
            )
            await cur.execute(DELETE_DOCUMENTS, (record.run_id,))
            await cur.executemany(
                INSERT_DOCUMENT,
                [(record.run_id, d.kind, d.filename, d.media_type, d.content) for d in documents],
            )

    async def lineage(self, run_id: str) -> list[str]:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_LINEAGE, (run_id,))
            rows = await cur.fetchall()
        return [str(r["run_id"]) for r in rows]

    async def get(self, run_id: str) -> RunRecord | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_RUN, (run_id,))
            row = await cur.fetchone()
        if row is None:
            return None
        return RunRecord(
            run_id=row["run_id"],
            parent_run_id=row["parent_run_id"],
            created_at=row["created_at"],
            part_id=row["part_id"],
            inputs=RunInputs(
                source=row["source"],
                step_name=row["step_name"],
                step_text=row["step_text"],
                requirements=bytes(row["requirements"]),
                task=bytes(row["task"]),
                readings=bytes(row["readings"]) if row["readings"] is not None else None,
                availability={str(k): bool(v) for k, v in row["availability"].items()},
                load={str(k): float(v) for k, v in row["load"].items()},
                directives=directives_from_json(row["directives"]),
                mode=row["mode"],
                stored_part_id=row["stored_part_id"],
            ),
            report=row["report"],
            status=row["status"],
        )

    async def report(self, run_id: str) -> JsonObject | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_REPORT, (run_id,))
            row = await cur.fetchone()
        if row is None:
            return None
        report: JsonObject = row["report"]
        return report

    async def recent(self, limit: int) -> list[RunSummary]:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_RECENT, (limit,))
            rows = await cur.fetchall()
        return [
            RunSummary(
                run_id=r["run_id"],
                parent_run_id=r["parent_run_id"],
                created_at=r["created_at"],
                part_id=r["part_id"],
                source=r["source"],
                step_count=r["step_count"] or 0,
                blocked_count=r["blocked_count"] or 0,
                question_count=r["question_count"] or 0,
                status=r["status"],
                stored_part_id=r["stored_part_id"],
            )
            for r in rows
        ]

    async def documents(self, run_id: str) -> list[DocumentInfo]:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_DOCUMENTS, (run_id,))
            rows = await cur.fetchall()
        return [
            DocumentInfo(
                kind=r["kind"],
                filename=r["filename"],
                media_type=r["media_type"],
                size_bytes=r["size_bytes"],
            )
            for r in rows
        ]

    async def document(self, run_id: str, kind: str) -> DocumentFile | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_DOCUMENT, (run_id, kind))
            row = await cur.fetchone()
        if row is None:
            return None
        return DocumentFile(
            kind=row["kind"],
            filename=row["filename"],
            media_type=row["media_type"],
            content=bytes(row["content"]),
        )
