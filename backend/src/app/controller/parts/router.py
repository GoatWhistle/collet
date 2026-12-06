from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from pydantic import Json

from app.controller import state
from app.controller.errors import ErrorResponse
from app.controller.parts.schemas import PartListResponse, PartSummarySchema
from app.controller.runs.report_schema import TaskSchema
from app.controller.runs.schemas import LoadPercent, PartGeometryResponse, RunCreated
from app.controller.uploads import read_upload
from app.usecase.parts import PartLibrary, PartUpload, StartPartRun

ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}

router = APIRouter(tags=["parts"])


@router.get("/parts", response_model=PartListResponse)
async def list_parts(library: Annotated[PartLibrary, Depends(state.parts)]) -> PartListResponse:
    return PartListResponse(parts=[PartSummarySchema.of(p) for p in await library.summaries()])


@router.post("/parts", response_model=PartSummarySchema, status_code=201, responses=ERRORS)
async def upload_part(
    library: Annotated[PartLibrary, Depends(state.parts)],
    step: Annotated[UploadFile, File()],
    requirements: Annotated[UploadFile, File()],
    task: Annotated[UploadFile | None, File()] = None,
    designation: Annotated[str | None, Form(max_length=64)] = None,
) -> PartSummarySchema:
    step_data = await read_upload(step, "STEP model")
    upload = PartUpload(
        step_name=step.filename or "model.step",
        step_text=step_data.decode("utf-8", errors="replace"),
        requirements=await read_upload(requirements, "requirements"),
        task=await read_upload(task, "task") if task else None,
        designation=designation,
    )
    return PartSummarySchema.of(await library.upload(upload))


@router.get("/parts/{part_id}", response_model=PartSummarySchema, responses=ERRORS)
async def get_part(
    part_id: str, library: Annotated[PartLibrary, Depends(state.parts)]
) -> PartSummarySchema:
    return PartSummarySchema.of(await library.get(part_id))


@router.get("/parts/{part_id}/geometry", response_model=PartGeometryResponse, responses=ERRORS)
async def get_part_geometry(
    part_id: str, library: Annotated[PartLibrary, Depends(state.parts)]
) -> PartGeometryResponse:
    return PartGeometryResponse.of(await library.geometry(part_id))


@router.get("/parts/{part_id}/task", response_model=TaskSchema, responses=ERRORS)
async def get_part_task(
    part_id: str, library: Annotated[PartLibrary, Depends(state.parts)]
) -> TaskSchema:
    return TaskSchema.model_validate(await library.task(part_id), from_attributes=True)


@router.delete("/parts/{part_id}", status_code=204, response_class=Response, responses=ERRORS)
async def delete_part(
    part_id: str, library: Annotated[PartLibrary, Depends(state.parts)]
) -> Response:
    await library.delete(part_id)
    return Response(status_code=204)


@router.post("/parts/{part_id}/runs", response_model=RunCreated, status_code=201, responses=ERRORS)
async def create_part_run(
    part_id: str,
    start: Annotated[StartPartRun, Depends(state.part_run)],
    task: Annotated[UploadFile | None, File()] = None,
    machine_ids: Annotated[list[str] | None, Form()] = None,
    mode: Annotated[Literal["auto", "interactive"], Form()] = "auto",
    load: Annotated[Json[dict[str, LoadPercent]] | None, Form()] = None,
) -> RunCreated:
    task_data = await read_upload(task, "task") if task else None
    return RunCreated(run_id=await start.execute(part_id, task_data, machine_ids, mode, load or {}))
