from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.domain.geometry import Shape
from app.usecase.dto import DocumentInfo, RunSummary, StoredBriefing
from app.usecase.runs import RunComparison

LoadPercent = Annotated[float, Field(ge=0, le=100)]


class AvailabilityRequest(BaseModel):
    availability: dict[str, bool] = Field(default_factory=dict)
    load: dict[str, LoadPercent] = Field(default_factory=dict)


class DemoRunRequest(AvailabilityRequest):
    mode: Literal["auto", "interactive"] = "auto"


class AvailabilityResponse(BaseModel):
    availability: dict[str, bool]


class RunCreated(BaseModel):
    run_id: str


class DemoPartsResponse(BaseModel):
    parts: list[str]


class RunSummarySchema(BaseModel):
    run_id: str
    parent_run_id: str | None
    created_at: datetime
    part_id: str | None
    designation: str
    source: str
    step_count: int
    blocked_count: int
    question_count: int
    status: Literal["completed", "awaiting_decision"]

    @classmethod
    def of(cls, summary: RunSummary) -> "RunSummarySchema":
        return cls(
            run_id=summary.run_id,
            parent_run_id=summary.parent_run_id,
            created_at=summary.created_at,
            part_id=summary.stored_part_id,
            designation=summary.part_id,
            source=summary.source,
            step_count=summary.step_count,
            blocked_count=summary.blocked_count,
            question_count=summary.question_count,
            status="awaiting_decision" if summary.status == "awaiting_decision" else "completed",
        )


class RunListResponse(BaseModel):
    runs: list[RunSummarySchema]


class DocumentInfoSchema(BaseModel):
    kind: str
    filename: str
    media_type: str
    size_bytes: int

    @classmethod
    def of(cls, info: DocumentInfo) -> "DocumentInfoSchema":
        return cls(
            kind=info.kind,
            filename=info.filename,
            media_type=info.media_type,
            size_bytes=info.size_bytes,
        )


class DocumentListResponse(BaseModel):
    documents: list[DocumentInfoSchema]


class StepChangeSchema(BaseModel):
    operation_id: str
    before: str | None
    after: str | None
    change: str


class ComparisonResponse(BaseModel):
    base_run_id: str
    other_run_id: str
    availability_changes: list[tuple[str, bool, bool]]
    steps: list[StepChangeSchema]
    blocked_before: list[str]
    blocked_after: list[str]
    questions_before: int
    questions_after: int

    @classmethod
    def of(cls, comparison: RunComparison) -> "ComparisonResponse":
        return cls(
            base_run_id=comparison.base_run_id,
            other_run_id=comparison.other_run_id,
            availability_changes=list(comparison.availability_changes),
            steps=[
                StepChangeSchema(
                    operation_id=s.operation_id, before=s.before, after=s.after, change=s.change
                )
                for s in comparison.steps
            ],
            blocked_before=list(comparison.blocked_before),
            blocked_after=list(comparison.blocked_after),
            questions_before=comparison.questions_before,
            questions_after=comparison.questions_after,
        )


class BoxSchema(BaseModel):
    low: tuple[float, float, float]
    high: tuple[float, float, float]


class OutlineSchema(BaseModel):
    face_id: str
    level: float
    loops: list[list[tuple[float, float]]]


class CylinderSchema(BaseModel):
    face_id: str
    radius: float
    axis_point: tuple[float, float, float]
    axis: str
    box: BoxSchema


class PlaneSchema(BaseModel):
    face_id: str
    orientation: str
    level: float
    box: BoxSchema


class PartGeometryResponse(BaseModel):
    box: BoxSchema
    outlines: list[OutlineSchema]
    cylinders: list[CylinderSchema]
    planes: list[PlaneSchema]
    entity_count: int

    @classmethod
    def of(cls, shape: Shape) -> "PartGeometryResponse":
        return cls(
            box=BoxSchema(low=shape.box.low, high=shape.box.high),
            outlines=[
                OutlineSchema(
                    face_id=o.face_id,
                    level=o.level,
                    loops=[[(round(x, 3), round(y, 3)) for x, y in loop] for loop in o.loops],
                )
                for o in shape.outlines
            ],
            cylinders=[
                CylinderSchema(
                    face_id=c.face_id,
                    radius=c.radius,
                    axis_point=c.axis_point,
                    axis=c.orientation.value,
                    box=BoxSchema(low=c.box.low, high=c.box.high),
                )
                for c in shape.cylinders
            ],
            planes=[
                PlaneSchema(
                    face_id=p.face_id,
                    orientation=p.orientation.value,
                    level=p.level,
                    box=BoxSchema(low=p.box.low, high=p.box.high),
                )
                for p in shape.planes
            ],
            entity_count=shape.entity_count,
        )


class StationNoteSchema(BaseModel):
    machine_id: str
    note: str


class BriefingSchema(BaseModel):
    created_at: datetime
    model: str
    summary: str
    stations: list[StationNoteSchema]
    attention: list[str]


class BriefingResponse(BaseModel):
    briefing: BriefingSchema | None

    @classmethod
    def of(cls, stored: StoredBriefing | None) -> "BriefingResponse":
        if stored is None:
            return cls(briefing=None)
        content = stored.briefing
        return cls(
            briefing=BriefingSchema(
                created_at=stored.created_at,
                model=stored.model,
                summary=content.summary,
                stations=[
                    StationNoteSchema(machine_id=s.machine_id, note=s.note)
                    for s in content.stations
                ],
                attention=list(content.attention),
            )
        )
