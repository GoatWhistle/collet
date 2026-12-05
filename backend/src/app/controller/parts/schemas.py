from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.usecase.dto import PartSummary


class PartSummarySchema(BaseModel):
    part_id: str
    designation: str
    name: str | None
    material: str | None
    source: Literal["case", "upload"]
    created_at: datetime
    step_name: str
    has_task: bool
    size_mm: tuple[float, float, float] | None
    element_count: int
    run_count: int

    @classmethod
    def of(cls, part: PartSummary) -> "PartSummarySchema":
        return cls(
            part_id=part.part_id,
            designation=part.designation,
            name=part.name,
            material=part.material,
            source="case" if part.source == "case" else "upload",
            created_at=part.created_at,
            step_name=part.step_name,
            has_task=part.has_task,
            size_mm=part.size_mm,
            element_count=part.element_count,
            run_count=part.run_count,
        )


class PartListResponse(BaseModel):
    parts: list[PartSummarySchema]
