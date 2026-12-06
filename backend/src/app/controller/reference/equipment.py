from typing import Annotated

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field, PositiveFloat

from app.controller import state
from app.controller.errors import ErrorResponse
from app.controller.reference.router import MachineSchema
from app.controller.runs.report_schema import ResourceSchema
from app.domain.reference import Machine, Resource
from app.usecase.equipment import EquipmentEditor

ID_PATTERN = r"^[A-Za-z0-9_-]{1,16}$"
ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}

router = APIRouter(tags=["reference"])


class MachineInput(BaseModel):
    machine_id: str = Field(pattern=ID_PATTERN)
    model: str
    equipment_type: str
    cnc_type: str
    available: bool = True
    load_pct: float = Field(default=0.0, ge=0, le=100)
    operation_ids: list[str]
    capacity_mm: tuple[PositiveFloat, PositiveFloat, PositiveFloat]
    tool_slots: int = Field(ge=1)
    max_spindle_rpm: PositiveFloat | None = None
    max_feed_mm_min: PositiveFloat | None = None
    positioning_limit_mm: PositiveFloat | None = None
    constraints: str = ""
    like_machine_id: str | None = None

    def machine(self) -> Machine:
        return Machine(
            machine_id=self.machine_id,
            model=self.model,
            equipment_type=self.equipment_type,
            cnc_type=self.cnc_type,
            available=self.available,
            operation_ids=tuple(dict.fromkeys(self.operation_ids)),
            capacity_mm=self.capacity_mm,
            tool_slots=self.tool_slots,
            max_spindle_rpm=self.max_spindle_rpm,
            max_feed_mm_min=self.max_feed_mm_min,
            positioning_limit_mm=self.positioning_limit_mm,
            constraints=self.constraints,
            load_pct=self.load_pct,
        )


class MachineUpdate(BaseModel):
    available: bool | None = None
    load_pct: float | None = Field(default=None, ge=0, le=100)


class ResourceInput(BaseModel):
    resource_id: str = Field(pattern=ID_PATTERN)
    category: str
    description: str
    diameter_mm: PositiveFloat | None = None
    work_length_mm: PositiveFloat | None = None
    machine_ids: list[str] = Field(default_factory=list)
    note: str = ""

    def resource(self) -> Resource:
        return Resource(
            resource_id=self.resource_id,
            category=self.category,
            description=self.description,
            diameter_mm=self.diameter_mm,
            work_length_mm=self.work_length_mm,
            machine_ids=tuple(dict.fromkeys(self.machine_ids)),
            note=self.note,
        )


@router.post("/reference/machines", response_model=MachineSchema, status_code=201, responses=ERRORS)
async def add_machine(
    body: MachineInput, editor: Annotated[EquipmentEditor, Depends(state.equipment)]
) -> MachineSchema:
    machine = await editor.add_machine(body.machine(), body.like_machine_id)
    return MachineSchema.model_validate(machine, from_attributes=True)


@router.patch("/reference/machines/{machine_id}", response_model=MachineSchema, responses=ERRORS)
async def update_machine(
    machine_id: str,
    body: MachineUpdate,
    editor: Annotated[EquipmentEditor, Depends(state.equipment)],
) -> MachineSchema:
    machine = await editor.update_machine(machine_id, body.available, body.load_pct)
    return MachineSchema.model_validate(machine, from_attributes=True)


@router.delete(
    "/reference/machines/{machine_id}",
    status_code=204,
    response_class=Response,
    responses=ERRORS,
)
async def delete_machine(
    machine_id: str, editor: Annotated[EquipmentEditor, Depends(state.equipment)]
) -> Response:
    await editor.delete_machine(machine_id)
    return Response(status_code=204)


@router.post(
    "/reference/resources", response_model=ResourceSchema, status_code=201, responses=ERRORS
)
async def add_resource(
    body: ResourceInput, editor: Annotated[EquipmentEditor, Depends(state.equipment)]
) -> ResourceSchema:
    resource = await editor.add_resource(body.resource())
    return ResourceSchema.model_validate(resource, from_attributes=True)


@router.delete(
    "/reference/resources/{resource_id}",
    status_code=204,
    response_class=Response,
    responses=ERRORS,
)
async def delete_resource(
    resource_id: str, editor: Annotated[EquipmentEditor, Depends(state.equipment)]
) -> Response:
    await editor.delete_resource(resource_id)
    return Response(status_code=204)
