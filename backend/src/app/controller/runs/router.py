from typing import Annotated, Literal
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile

from app.controller import state
from app.controller.errors import ErrorResponse
from app.controller.runs.report_schema import RunReportSchema
from app.controller.runs.schemas import (
    AvailabilityRequest,
    AvailabilityResponse,
    BriefingResponse,
    ComparisonResponse,
    DemoPartsResponse,
    DemoRunRequest,
    DocumentInfoSchema,
    DocumentListResponse,
    PartGeometryResponse,
    RunCreated,
    RunListResponse,
    RunSummarySchema,
)
from app.domain.errors import InvalidCaseFile
from app.usecase.briefing import RouteBriefing
from app.usecase.dto import RunInputs
from app.usecase.interface import CaseFileReader
from app.usecase.pipeline import RunPipeline
from app.usecase.runs import PartGeometry, RerunPipeline, RunQueries, StartDemoRun

MAX_UPLOAD_BYTES = 30 * 1024 * 1024
ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}

router = APIRouter(tags=["runs"])


async def _read(upload: UploadFile, label: str) -> bytes:
    data = await upload.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise InvalidCaseFile(f"{label} is larger than 30 MB")
    if not data:
        raise InvalidCaseFile(f"{label} is empty")
    return data


@router.post("/runs", response_model=RunCreated, status_code=201, responses=ERRORS)
async def create_run(
    pipeline: Annotated[RunPipeline, Depends(state.pipeline)],
    files: Annotated[CaseFileReader, Depends(state.files)],
    step: Annotated[UploadFile, File()],
    requirements: Annotated[UploadFile, File()],
    task: Annotated[UploadFile, File()],
    readings: Annotated[UploadFile | None, File()] = None,
    availability: Annotated[UploadFile | None, File()] = None,
    mode: Annotated[Literal["auto", "interactive"], Form()] = "auto",
) -> RunCreated:
    step_data = await _read(step, "STEP model")
    overrides = (
        files.availability(await _read(availability, "availability")) if availability else {}
    )
    inputs = RunInputs(
        source="upload",
        step_name=step.filename or "model.step",
        step_text=step_data.decode("utf-8", errors="replace"),
        requirements=await _read(requirements, "requirements"),
        task=await _read(task, "task"),
        readings=await _read(readings, "readings") if readings else None,
        availability=overrides,
        mode=mode,
    )
    return RunCreated(run_id=await pipeline.execute(inputs))


@router.post("/runs/availability", response_model=AvailabilityResponse, responses=ERRORS)
async def parse_availability(
    files: Annotated[CaseFileReader, Depends(state.files)],
    availability: Annotated[UploadFile, File()],
) -> AvailabilityResponse:
    return AvailabilityResponse(
        availability=files.availability(await _read(availability, "availability"))
    )


@router.get("/runs/demo", response_model=DemoPartsResponse)
async def demo_parts(demo: Annotated[StartDemoRun, Depends(state.demo)]) -> DemoPartsResponse:
    return DemoPartsResponse(parts=list(demo.parts()))


@router.post("/runs/demo/{part}", response_model=RunCreated, status_code=201, responses=ERRORS)
async def create_demo_run(
    part: str,
    body: DemoRunRequest,
    demo: Annotated[StartDemoRun, Depends(state.demo)],
) -> RunCreated:
    return RunCreated(run_id=await demo.execute(part, body.availability, body.mode))


@router.get("/runs", response_model=RunListResponse)
async def list_runs(
    runs: Annotated[RunQueries, Depends(state.runs)],
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> RunListResponse:
    return RunListResponse(runs=[RunSummarySchema.of(r) for r in await runs.recent(limit)])


@router.get("/runs/{run_id}", response_model=RunReportSchema, responses=ERRORS)
async def get_run(run_id: str, runs: Annotated[RunQueries, Depends(state.runs)]) -> RunReportSchema:
    return RunReportSchema.model_validate(await runs.report(run_id))


@router.get("/runs/{run_id}/geometry", response_model=PartGeometryResponse, responses=ERRORS)
async def get_geometry(
    run_id: str, geometry: Annotated[PartGeometry, Depends(state.geometry)]
) -> PartGeometryResponse:
    return PartGeometryResponse.of(await geometry.execute(run_id))


@router.post("/runs/{run_id}/rerun", response_model=RunCreated, status_code=201, responses=ERRORS)
async def rerun(
    run_id: str,
    body: AvailabilityRequest,
    rerun: Annotated[RerunPipeline, Depends(state.rerun)],
) -> RunCreated:
    return RunCreated(run_id=await rerun.execute(run_id, body.availability))


@router.get(
    "/runs/{run_id}/compare/{other_id}", response_model=ComparisonResponse, responses=ERRORS
)
async def compare(
    run_id: str, other_id: str, runs: Annotated[RunQueries, Depends(state.runs)]
) -> ComparisonResponse:
    return ComparisonResponse.of(await runs.compare(run_id, other_id))


@router.get("/runs/{run_id}/briefing", response_model=BriefingResponse, responses=ERRORS)
async def get_briefing(
    run_id: str, briefing: Annotated[RouteBriefing, Depends(state.briefing)]
) -> BriefingResponse:
    return BriefingResponse.of(await briefing.get(run_id))


@router.post("/runs/{run_id}/briefing", response_model=BriefingResponse, responses=ERRORS)
async def create_briefing(
    run_id: str, briefing: Annotated[RouteBriefing, Depends(state.briefing)]
) -> BriefingResponse:
    return BriefingResponse.of(await briefing.generate(run_id))


@router.get("/runs/{run_id}/documents", response_model=DocumentListResponse, responses=ERRORS)
async def list_documents(
    run_id: str, runs: Annotated[RunQueries, Depends(state.runs)]
) -> DocumentListResponse:
    documents = await runs.documents(run_id)
    return DocumentListResponse(documents=[DocumentInfoSchema.of(d) for d in documents])


@router.get(
    "/runs/{run_id}/documents/{kind}",
    response_class=Response,
    responses={200: {"content": {"application/octet-stream": {}}}, **ERRORS},
)
async def download_document(
    run_id: str, kind: str, runs: Annotated[RunQueries, Depends(state.runs)]
) -> Response:
    document = await runs.document(run_id, kind)
    disposition = f"attachment; filename*=UTF-8''{quote(document.filename)}"
    return Response(
        content=document.content,
        media_type=document.media_type,
        headers={"Content-Disposition": disposition},
    )
