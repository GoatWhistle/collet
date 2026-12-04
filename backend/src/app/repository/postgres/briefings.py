from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg.types.json import Jsonb

from app.domain.briefing import Briefing, StationNote
from app.usecase.dto import StoredBriefing

UPSERT_BRIEFING = """
INSERT INTO run_briefing (run_id, created_at, model, summary, stations, attention)
VALUES (%s, %s, %s, %s, %s, %s)
ON CONFLICT ON CONSTRAINT run_briefing_pk DO UPDATE
SET created_at = EXCLUDED.created_at, model = EXCLUDED.model, summary = EXCLUDED.summary,
    stations = EXCLUDED.stations, attention = EXCLUDED.attention
"""
SELECT_BRIEFING = """
SELECT run_id, created_at, model, summary, stations, attention
FROM run_briefing WHERE run_id = %s
"""


class PostgresBriefingRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def save(self, briefing: StoredBriefing) -> None:
        content = briefing.briefing
        stations = [{"machine_id": s.machine_id, "note": s.note} for s in content.stations]
        async with self._db.cursor() as cur:
            await cur.execute(
                UPSERT_BRIEFING,
                (
                    briefing.run_id,
                    briefing.created_at,
                    briefing.model,
                    content.summary,
                    Jsonb(stations),
                    Jsonb(list(content.attention)),
                ),
            )

    async def get(self, run_id: str) -> StoredBriefing | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_BRIEFING, (run_id,))
            row = await cur.fetchone()
        if row is None:
            return None
        return StoredBriefing(
            run_id=row["run_id"],
            created_at=row["created_at"],
            model=row["model"],
            briefing=Briefing(
                summary=row["summary"],
                stations=tuple(
                    StationNote(machine_id=str(s["machine_id"]), note=str(s["note"]))
                    for s in row["stations"]
                ),
                attention=tuple(str(text) for text in row["attention"]),
            ),
        )
