from pathlib import PurePath
from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel

from app.controller import state
from app.controller.errors import ErrorResponse
from app.domain.errors import InvalidVibrationFile
from app.domain.vibration import VelocityAnalysis
from app.usecase.vibration import VibrationAnalysis

router = APIRouter(tags=["vibration"])
MAX_DAT_BYTES = 80 * 1024 * 1024
ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
}


class RecordingsResponse(BaseModel):
    names: list[str]


class PointSchema(BaseModel):
    time_s: float
    rms_mm_s: float
    peak_mm_s: float
    crest: float


class ChannelSchema(BaseModel):
    index: int
    rms_mm_s: float
    peak_mm_s: float
    crest: float
    zone: str
    points: list[PointSchema]


class AnalysisResponse(BaseModel):
    name: str
    sample_rate_hz: float
    duration_s: float
    window_s: float
    band_hz: tuple[float, float]
    channels: list[ChannelSchema]

    @classmethod
    def of(cls, analysis: VelocityAnalysis) -> "AnalysisResponse":
        return cls.model_validate(analysis, from_attributes=True)


@router.get("/vibration/recordings", response_model=RecordingsResponse)
async def recordings(
    vibration: Annotated[VibrationAnalysis, Depends(state.vibration)],
) -> RecordingsResponse:
    return RecordingsResponse(names=list(vibration.names()))


@router.get("/vibration/recordings/{name}", response_model=AnalysisResponse, responses=ERRORS)
async def recording(
    name: str, vibration: Annotated[VibrationAnalysis, Depends(state.vibration)]
) -> AnalysisResponse:
    return AnalysisResponse.of(await vibration.stored(name))


@router.post("/vibration/analyze", response_model=AnalysisResponse, responses=ERRORS)
async def analyze(
    file: Annotated[UploadFile, File()],
    vibration: Annotated[VibrationAnalysis, Depends(state.vibration)],
) -> AnalysisResponse:
    data = await file.read(MAX_DAT_BYTES + 1)
    if len(data) > MAX_DAT_BYTES:
        raise InvalidVibrationFile("File is larger than 80 MB")
    name = PurePath(file.filename or "upload.dat").stem
    return AnalysisResponse.of(await vibration.uploaded(name, data))
