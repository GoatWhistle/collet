from pathlib import PurePath
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Query, UploadFile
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


class VibrationRecordingsResponse(BaseModel):
    names: list[str]


class VibrationPointSchema(BaseModel):
    time_s: float
    rms_mm_s: float
    peak_mm_s: float
    crest: float
    anomaly: float | None
    alarm: bool


class VibrationNormSchema(BaseModel):
    method: str
    reference: str | None
    train_until_s: float
    calibration_until_s: float
    alarm_level: float
    expected_alarm_share: float
    alarm_share: float


class VibrationChannelSchema(BaseModel):
    index: int
    rms_mm_s: float
    peak_mm_s: float
    crest: float
    zone: Literal["A", "B", "C", "D"] | None
    fault: Literal["adc_clipping", "implausible_level"] | None
    clipped_share: float
    points: list[VibrationPointSchema]
    norm: VibrationNormSchema | None


class VibrationAnalysisResponse(BaseModel):
    name: str
    sample_rate_hz: float
    duration_s: float
    window_s: float
    band_hz: tuple[float, float]
    channels: list[VibrationChannelSchema]

    @classmethod
    def of(cls, analysis: VelocityAnalysis) -> "VibrationAnalysisResponse":
        return cls.model_validate(analysis, from_attributes=True)


@router.get("/vibration/recordings", response_model=VibrationRecordingsResponse)
async def recordings(
    vibration: Annotated[VibrationAnalysis, Depends(state.vibration)],
) -> VibrationRecordingsResponse:
    return VibrationRecordingsResponse(names=list(vibration.names()))


@router.get(
    "/vibration/recordings/{name}", response_model=VibrationAnalysisResponse, responses=ERRORS
)
async def recording(
    name: str,
    vibration: Annotated[VibrationAnalysis, Depends(state.vibration)],
    norm: Annotated[str | None, Query(max_length=200)] = None,
) -> VibrationAnalysisResponse:
    return VibrationAnalysisResponse.of(await vibration.stored(name, norm))


@router.post("/vibration/analyze", response_model=VibrationAnalysisResponse, responses=ERRORS)
async def analyze(
    file: Annotated[UploadFile, File()],
    vibration: Annotated[VibrationAnalysis, Depends(state.vibration)],
    norm: Annotated[str | None, Query(max_length=200)] = None,
) -> VibrationAnalysisResponse:
    data = await file.read(MAX_DAT_BYTES + 1)
    if len(data) > MAX_DAT_BYTES:
        raise InvalidVibrationFile("File is larger than 80 MB")
    name = PurePath(file.filename or "upload.dat").stem
    return VibrationAnalysisResponse.of(await vibration.uploaded(name, data, norm))
