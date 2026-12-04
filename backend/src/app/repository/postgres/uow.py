from contextlib import AbstractAsyncContextManager
from typing import Self

from psycopg import AsyncConnection
from psycopg.rows import DictRow, dict_row
from psycopg_pool import AsyncConnectionPool

from app.repository.postgres.briefings import PostgresBriefingRepository
from app.repository.postgres.equipment import PostgresEquipmentRepository
from app.repository.postgres.machine_data import PostgresMachineDataRepository
from app.repository.postgres.messages import PostgresMessageRepository
from app.repository.postgres.models import PostgresForecastModelRepository
from app.repository.postgres.parts import PostgresPartRepository
from app.repository.postgres.reference import PostgresReferenceRepository
from app.repository.postgres.runs import PostgresRunRepository


def open_pool(url: str) -> AsyncConnectionPool[AsyncConnection[DictRow]]:
    return AsyncConnectionPool(
        url,
        min_size=1,
        max_size=8,
        open=False,
        kwargs={"row_factory": dict_row},
        connection_class=AsyncConnection[DictRow],
    )


class PostgresUnitOfWork:
    reference: PostgresReferenceRepository
    machine_data: PostgresMachineDataRepository
    models: PostgresForecastModelRepository
    runs: PostgresRunRepository
    briefings: PostgresBriefingRepository
    messages: PostgresMessageRepository
    parts: PostgresPartRepository
    equipment: PostgresEquipmentRepository

    def __init__(self, pool: AsyncConnectionPool[AsyncConnection[DictRow]]) -> None:
        self._pool = pool
        self._lease: AbstractAsyncContextManager[AsyncConnection[DictRow]] | None = None
        self._connection: AsyncConnection[DictRow] | None = None
        self._committed = False

    async def __aenter__(self) -> Self:
        self._lease = self._pool.connection()
        connection = await self._lease.__aenter__()
        self._connection = connection
        self.reference = PostgresReferenceRepository(connection)
        self.machine_data = PostgresMachineDataRepository(connection)
        self.models = PostgresForecastModelRepository(connection)
        self.runs = PostgresRunRepository(connection)
        self.briefings = PostgresBriefingRepository(connection)
        self.messages = PostgresMessageRepository(connection)
        self.parts = PostgresPartRepository(connection)
        self.equipment = PostgresEquipmentRepository(connection)
        return self

    async def __aexit__(self, *exc: object) -> None:
        assert self._lease is not None and self._connection is not None
        if not self._committed:
            await self._connection.rollback()
        await self._lease.__aexit__(None, None, None)

    async def commit(self) -> None:
        assert self._connection is not None
        await self._connection.commit()
        self._committed = True
