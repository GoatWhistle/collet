import os
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from fastapi import FastAPI
from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg_pool import AsyncConnectionPool

from app.adapter.casefiles.library import FolderCaseLibrary
from app.adapter.casefiles.reader import CaseFiles
from app.adapter.log.stdlib import StdlibLogger
from app.adapter.ml.sklearn_forecast import SklearnForecastTrainer
from app.adapter.office.renderer import OfficeRenderer
from app.adapter.opendata.bearing_examples import BearingFailureExamples
from app.adapter.step.occt_reader import OcctStepReader
from app.adapter.vibration.folder import FolderVibrationRecordings
from app.adapter.vibration.velocity import NumpyVelocityAnalyzer
from app.controller.errors import ErrorHandlers
from app.controller.router import api_router_v1
from app.domain.inference import Tier
from app.repository.postgres.uow import PostgresUnitOfWork, open_pool
from app.settings import ConfigError, LanguageProvider, Settings, load_settings
from app.usecase.blend_plan import BlendPlanner
from app.usecase.briefing import RouteBriefing
from app.usecase.case_folders import CaseFolders
from app.usecase.case_roles import CaseFileRoles
from app.usecase.dialog import PlanDialog
from app.usecase.equipment import EquipmentEditor
from app.usecase.equipment_kinds import EquipmentClassifier
from app.usecase.forecast import ForecastQueries, TrainForecast
from app.usecase.interface import LanguageModel, UnitOfWork
from app.usecase.matching import FeatureMatcher
from app.usecase.part_analysis import PartAnalysis
from app.usecase.parts import PartLibrary, StartPartRun
from app.usecase.pipeline import RunPipeline
from app.usecase.process_plan import ProcessPlanner
from app.usecase.reference import ReferenceQueries, SeedReference, ShopRulesEditor
from app.usecase.runs import PartGeometry, RerunPipeline, RunQueries, StartDemoRun
from app.usecase.shop_policy import ShopPolicyReader
from app.usecase.table_headers import TableHeaders
from app.usecase.task_reader import TaskReader
from app.usecase.vibration import VibrationAnalysis


@dataclass(frozen=True, slots=True)
class Services:
    pool: AsyncConnectionPool[AsyncConnection[DictRow]]
    files: CaseFiles
    folders: CaseFolders
    library: FolderCaseLibrary
    seed: SeedReference
    shop_rules: ShopRulesEditor
    reference: ReferenceQueries
    train: TrainForecast
    forecast: ForecastQueries
    pipeline: RunPipeline
    rerun: RerunPipeline
    demo: StartDemoRun
    runs: RunQueries
    geometry: PartGeometry
    briefing: RouteBriefing
    dialog: PlanDialog
    parts: PartLibrary
    part_run: StartPartRun
    equipment: EquipmentEditor
    vibration: VibrationAnalysis

    async def aclose(self) -> None:
        await self.pool.close()


def utc_now() -> datetime:
    return datetime.now(UTC)


def new_message_id() -> str:
    return f"msg-{datetime.now(UTC):%Y%m%d%H%M%S%f}-{uuid.uuid4().hex[:6]}"


def new_part_id() -> str:
    return f"part-{datetime.now(UTC):%Y%m%d-%H%M%S}-{uuid.uuid4().hex[:6]}"


def new_run_id() -> str:
    return f"run-{datetime.now(UTC):%Y%m%d-%H%M%S}-{uuid.uuid4().hex[:6]}"


def build_language_model(settings: Settings) -> LanguageModel | None:
    name = settings.language_model_name
    if settings.language_provider is LanguageProvider.CODEX:
        from app.adapter.llm import codex_agent

        models = codex_agent.DEFAULT_MODELS | ({Tier.SMART: name} if name else {})
        return codex_agent.CodexAgentModel(models)
    if settings.language_provider is LanguageProvider.CLAUDE:
        from app.adapter.llm import claude_agent

        models = claude_agent.DEFAULT_MODELS | ({Tier.SMART: name} if name else {})
        route = claude_agent.ProxyRoute(
            proxy=settings.claude_proxy,
            ca_file=settings.claude_ca_file,
            token_file=settings.claude_token_file,
        )
        return claude_agent.ClaudeAgentModel(models, route)
    if settings.language_provider is LanguageProvider.DEEPSEEK:
        from app.adapter.llm import deepseek

        if settings.deepseek_api_key is None:
            raise ConfigError("LANGUAGE_MODEL=deepseek needs DEEPSEEK_API_KEY")
        return deepseek.DeepSeekModel(
            settings.deepseek_api_key,
            name or settings.deepseek_model,
            settings.deepseek_url,
            settings.deepseek_ca_file,
        )
    return None


async def build_services(settings: Settings) -> Services:
    pool = open_pool(settings.database_url)
    await pool.open(wait=True, timeout=30)

    def uow() -> UnitOfWork:
        return PostgresUnitOfWork(pool)

    logger = StdlibLogger("app")
    files = CaseFiles()
    step_reader = OcctStepReader()
    train = TrainForecast(
        uow,
        SklearnForecastTrainer(),
        BearingFailureExamples(Path(settings.data_dir)),
        utc_now,
        logger,
    )
    language_model = build_language_model(settings)
    shop_policy = ShopPolicyReader(language_model, logger)
    equipment_kinds = EquipmentClassifier(language_model)
    tasks = TaskReader(files, language_model)
    folders = CaseFolders(CaseFileRoles(files, language_model), TableHeaders(language_model), files)
    library = FolderCaseLibrary(settings.data_dir)
    pipeline = RunPipeline(
        uow=uow,
        analysis=PartAnalysis(
            step_reader,
            FeatureMatcher(language_model, logger),
            ProcessPlanner(language_model, logger),
            BlendPlanner(language_model, logger),
        ),
        tasks=tasks,
        folders=folders,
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
        folders=folders,
        library=library,
        seed=SeedReference(uow, files, shop_policy, equipment_kinds, utc_now, logger),
        shop_rules=ShopRulesEditor(uow, files, shop_policy, utc_now),
        reference=ReferenceQueries(uow),
        train=train,
        forecast=ForecastQueries(uow),
        pipeline=pipeline,
        rerun=RerunPipeline(uow, pipeline),
        demo=StartDemoRun(library, folders, pipeline, uow),
        runs=RunQueries(uow),
        geometry=PartGeometry(uow, step_reader),
        briefing=RouteBriefing(uow, language_model, utc_now, logger),
        dialog=PlanDialog(uow, pipeline, language_model, utc_now, new_message_id, logger),
        parts=PartLibrary(uow, step_reader, files, tasks, folders, utc_now, new_part_id),
        part_run=StartPartRun(uow, pipeline),
        equipment=EquipmentEditor(uow, equipment_kinds),
        vibration=VibrationAnalysis(
            FolderVibrationRecordings(Path(settings.data_dir) / "vibration" / "telemetry"),
            NumpyVelocityAnalyzer(),
        ),
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or load_settings(os.environ)
    logger = StdlibLogger("app")

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        services = await build_services(config)
        for name in (
            "files",
            "folders",
            "reference",
            "train",
            "forecast",
            "pipeline",
            "rerun",
            "demo",
            "runs",
            "geometry",
            "briefing",
            "dialog",
            "parts",
            "part_run",
            "equipment",
            "shop_rules",
            "vibration",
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
