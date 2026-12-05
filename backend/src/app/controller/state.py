from typing import cast

from fastapi import Request

from app.usecase.briefing import RouteBriefing
from app.usecase.case_folders import CaseFolders
from app.usecase.dialog import PlanDialog
from app.usecase.equipment import EquipmentEditor
from app.usecase.vibration import VibrationAnalysis
from app.usecase.forecast import ForecastQueries, TrainForecast
from app.usecase.interface import CaseFileReader
from app.usecase.parts import PartLibrary, StartPartRun
from app.usecase.pipeline import RunPipeline
from app.usecase.reference import ReferenceQueries, ShopRulesEditor
from app.usecase.runs import PartGeometry, RerunPipeline, RunQueries, StartDemoRun


def parts(request: Request) -> PartLibrary:
    return cast(PartLibrary, request.app.state.parts)


def part_run(request: Request) -> StartPartRun:
    return cast(StartPartRun, request.app.state.part_run)


def equipment(request: Request) -> EquipmentEditor:
    return cast(EquipmentEditor, request.app.state.equipment)


def pipeline(request: Request) -> RunPipeline:
    return cast(RunPipeline, request.app.state.pipeline)


def rerun(request: Request) -> RerunPipeline:
    return cast(RerunPipeline, request.app.state.rerun)


def demo(request: Request) -> StartDemoRun:
    return cast(StartDemoRun, request.app.state.demo)


def runs(request: Request) -> RunQueries:
    return cast(RunQueries, request.app.state.runs)


def geometry(request: Request) -> PartGeometry:
    return cast(PartGeometry, request.app.state.geometry)


def reference(request: Request) -> ReferenceQueries:
    return cast(ReferenceQueries, request.app.state.reference)


def train(request: Request) -> TrainForecast:
    return cast(TrainForecast, request.app.state.train)


def vibration(request: Request) -> VibrationAnalysis:
    return cast(VibrationAnalysis, request.app.state.vibration)


def forecast(request: Request) -> ForecastQueries:
    return cast(ForecastQueries, request.app.state.forecast)


def files(request: Request) -> CaseFileReader:
    return cast(CaseFileReader, request.app.state.files)


def briefing(request: Request) -> RouteBriefing:
    return cast(RouteBriefing, request.app.state.briefing)


def dialog(request: Request) -> PlanDialog:
    return cast(PlanDialog, request.app.state.dialog)


def shop_rules(request: Request) -> ShopRulesEditor:
    return cast(ShopRulesEditor, request.app.state.shop_rules)


def folders(request: Request) -> CaseFolders:
    return cast(CaseFolders, request.app.state.folders)
