from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg.types.json import Jsonb

from app.usecase.dto import StoredMessage

INSERT_MESSAGE = """
INSERT INTO run_message (message_id, thread_id, run_id, created_at, role, body, payload)
VALUES (%s, %s, %s, %s, %s, %s, %s)
"""
SELECT_THREAD = """
SELECT message_id, thread_id, run_id, created_at, role, body, payload
FROM run_message WHERE thread_id = %s ORDER BY created_at, message_id
"""


class PostgresMessageRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def add(self, message: StoredMessage) -> None:
        async with self._db.cursor() as cur:
            await cur.execute(
                INSERT_MESSAGE,
                (
                    message.message_id,
                    message.thread_id,
                    message.run_id,
                    message.created_at,
                    message.role,
                    message.body,
                    Jsonb(message.payload),
                ),
            )

    async def thread(self, thread_id: str) -> list[StoredMessage]:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_THREAD, (thread_id,))
            rows = await cur.fetchall()
        return [
            StoredMessage(
                message_id=r["message_id"],
                thread_id=r["thread_id"],
                run_id=r["run_id"],
                created_at=r["created_at"],
                role=r["role"],
                body=r["body"],
                payload=r["payload"],
            )
            for r in rows
        ]
