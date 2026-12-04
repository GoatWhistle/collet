from collections.abc import Sequence

from psycopg import AsyncConnection
from psycopg.rows import DictRow

from app.domain.reference import MachineEvent, Reading
from app.usecase.dto import MachineHistory

INSERT_READING = """
INSERT INTO machine_reading (machine_id, taken_at, state, operating_hours, spindle_load_pct,
    spindle_temp_c, vibration_rms_mm_s, warning_count)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
ON CONFLICT ON CONSTRAINT machine_reading_pk DO NOTHING
"""
INSERT_EVENT = """
INSERT INTO machine_event (event_id, machine_id, started_at, ended_at, event_type, cause_code)
VALUES (%s, %s, %s, %s, %s, %s)
ON CONFLICT (event_id) DO NOTHING
"""
SELECT_READINGS = """
SELECT machine_id, taken_at, state, operating_hours, spindle_load_pct, spindle_temp_c,
    vibration_rms_mm_s, warning_count
FROM machine_reading ORDER BY machine_id, taken_at
"""
SELECT_EVENTS = """
SELECT event_id, machine_id, started_at, ended_at, event_type, cause_code
FROM machine_event ORDER BY started_at, event_id
"""


class PostgresMachineDataRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def add_readings(self, readings: Sequence[Reading]) -> int:
        async with self._db.cursor() as cur:
            await cur.executemany(
                INSERT_READING,
                [
                    (
                        r.machine_id,
                        r.taken_at,
                        r.state,
                        r.operating_hours,
                        r.spindle_load_pct,
                        r.spindle_temp_c,
                        r.vibration_rms_mm_s,
                        r.warning_count,
                    )
                    for r in readings
                ],
            )
        return len(readings)

    async def add_events(self, events: Sequence[MachineEvent]) -> int:
        async with self._db.cursor() as cur:
            await cur.executemany(
                INSERT_EVENT,
                [
                    (e.event_id, e.machine_id, e.started_at, e.ended_at, e.event_type, e.cause_code)
                    for e in events
                ],
            )
        return len(events)

    async def history(self) -> MachineHistory:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_READINGS)
            readings = await cur.fetchall()
            await cur.execute(SELECT_EVENTS)
            events = await cur.fetchall()
        return MachineHistory(
            readings=tuple(
                Reading(
                    machine_id=r["machine_id"],
                    taken_at=r["taken_at"],
                    state=r["state"],
                    operating_hours=r["operating_hours"],
                    spindle_load_pct=r["spindle_load_pct"],
                    spindle_temp_c=r["spindle_temp_c"],
                    vibration_rms_mm_s=r["vibration_rms_mm_s"],
                    warning_count=r["warning_count"],
                )
                for r in readings
            ),
            events=tuple(
                MachineEvent(
                    event_id=e["event_id"],
                    machine_id=e["machine_id"],
                    started_at=e["started_at"],
                    ended_at=e["ended_at"],
                    event_type=e["event_type"],
                    cause_code=e["cause_code"],
                )
                for e in events
            ),
        )
