import os
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import UTC, datetime

from fastapi import FastAPI
from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg_pool import AsyncConnectionPool

from app.adapter.casefiles.library import FolderCaseLibrary
from app.adapter.casefiles.reader import CaseFiles
from app.adapter.log.stdlib import StdlibLogger
from app.adapter.ml.sklearn_forecast import SklearnForecastTrainer
from app.adapter.office.renderer import OfficeRenderer
from app.adapter.step.reader import StepReader
from app.controller.errors import ErrorHandlers
from app.controller.router import api_router_v1
from app.repository.postgres.uow import PostgresUnitOfWork, open_pool
from app.settings import Settings, load_settings
from app.usecase.forecast import ForecastQueries, TrainForecast
from app.usecase.interface import UnitOfWork
from app.usecase.pipeline import RunPipeline
from app.usecase.reference import ReferenceQueries, SeedReference
from app.usecase.runs import PartGeometry, RerunPipeline, RunQueries, StartDemoRun


@dataclass(frozen=True, slots=True)
class Services:
    pool: AsyncConnectionPool[AsyncConnection[DictRow]]
    files: CaseFiles
    seed: SeedReference
    reference: ReferenceQueries
    train: TrainForecast
    forecast: ForecastQueries
    pipeline: RunPipeline
    rerun: RerunPipeline
    demo: StartDemoRun
    runs: RunQueries
    geometry: PartGeometry

    async def aclose(self) -> None:
        await self.pool.close()


def utc_now() -> datetime:
    return datetime.now(UTC)


def new_run_id() -> str:
    return f"run-{datetime.now(UTC):%Y%m%d-%H%M%S}-{uuid.uuid4().hex[:6]}"


async def build_services(settings: Settings) -> Services:
    pool = open_pool(settings.database_url)
    await pool.open(wait=True, timeout=30)

    def uow() -> UnitOfWork:
        return PostgresUnitOfWork(pool)

    logger = StdlibLogger("app")
    files = CaseFiles()
    step_reader = StepReader()
    train = TrainForecast(uow, SklearnForecastTrainer(), utc_now, logger)
    pipeline = RunPipeline(
        uow=uow,
        step_reader=step_reader,
        files=files,
        renderer=OfficeRenderer(settings.document_font),
        train=train,
        clock=utc_now,
        ids=new_run_id,
        logger=logger,
    )
    return Services(
        pool=pool,
        files=files,
        seed=SeedReference(uow, files, logger),
        reference=ReferenceQueries(uow),
        train=train,
        forecast=ForecastQueries(uow),
        pipeline=pipeline,
        rerun=RerunPipeline(uow, pipeline),
        demo=StartDemoRun(FolderCaseLibrary(settings.data_dir), pipeline),
        runs=RunQueries(uow),
        geometry=PartGeometry(uow, step_reader),
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or load_settings(os.environ)
    logger = StdlibLogger("app")

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        services = await build_services(config)
        for name in (
            "files",
            "reference",
            "train",
            "forecast",
            "pipeline",
            "rerun",
            "demo",
            "runs",
            "geometry",
        ):
            setattr(app.state, name, getattr(services, name))
        try:
            yield
        finally:
            await services.aclose()

    app = FastAPI(title="Route planner", lifespan=lifespan)
    ErrorHandlers(logger).register(app)
    app.include_router(api_router_v1)
    return app
