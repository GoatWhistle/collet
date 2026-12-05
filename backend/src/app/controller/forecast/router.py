from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from app.controller import state
from app.controller.errors import ErrorResponse
from app.usecase.dto import StoredModel
from app.usecase.forecast import ForecastQueries, TrainForecast
from app.usecase.reference import ReferenceQueries

router = APIRouter(tags=["forecast"])
ERRORS: dict[int | str, dict[str, object]] = {
    422: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}


class DayAheadFoldSchema(BaseModel):
    test_from: str
    test_size: int
    test_positive: int
    pr_auc: float
    roc_auc: float
    threshold: float | None = None


class DayAheadSchema(BaseModel):
    lead_h: int
    span_h: int
    pr_auc: float
    roc_auc: float
    prevalence: float
    permutation_p95: float
    schedule_pr_auc: float
    schedule_roc_auc: float
    test_size: int
    test_positive: int
    folds: list[DayAheadFoldSchema]
    precision: float | None = None
    recall: float | None = None
    false_alarm_rate: float | None = None
    failures_total: int | None = None
    failures_warned: int | None = None
    median_lead_h: float | None = None


class MetricsSchema(BaseModel):
    metric_name: str
    metric_value: float
    roc_auc: float
    baseline_value: float
    precision_at_threshold: float
    recall_at_threshold: float
    threshold: float
    train_size: int
    train_positive: int
    test_size: int
    test_positive: int
    train_period: str
    test_period: str
    day_ahead: DayAheadSchema | None


class WeightSchema(BaseModel):
    feature: str
    weight: float
    mean: float
    scale: float


class TestPointSchema(BaseModel):
    machine_id: str
    taken_at: datetime
    probability: float
    label: int


class ModelResponse(BaseModel):
    version: str
    trained_at: datetime
    metrics: MetricsSchema
    weights: list[WeightSchema]
    bias: float
    test_points: list[TestPointSchema]

    @classmethod
    def of(cls, stored: StoredModel) -> "ModelResponse":
        model = stored.model
        return cls(
            version=stored.version,
            trained_at=stored.trained_at,
            metrics=MetricsSchema.model_validate(stored.metrics, from_attributes=True),
            weights=[
                WeightSchema(feature=name, weight=weight, mean=mean, scale=scale)
                for name, weight, mean, scale in zip(
                    model.feature_names, model.weights, model.means, model.scales, strict=True
                )
            ],
            bias=model.bias,
            test_points=[
                TestPointSchema(machine_id=m, taken_at=at, probability=p, label=label)
                for m, at, p, label in stored.test_points
            ],
        )


class ReadingSchema(BaseModel):
    machine_id: str
    taken_at: datetime
    state: str
    operating_hours: float
    spindle_load_pct: float
    spindle_temp_c: float
    vibration_rms_mm_s: float
    warning_count: int


class EventSchema(BaseModel):
    event_id: str
    machine_id: str
    started_at: datetime
    ended_at: datetime
    event_type: str
    cause_code: str


class ReadingsResponse(BaseModel):
    readings: list[ReadingSchema]
    events: list[EventSchema]


@router.get("/forecast/model", response_model=ModelResponse, responses=ERRORS)
async def model(forecast: Annotated[ForecastQueries, Depends(state.forecast)]) -> ModelResponse:
    return ModelResponse.of(await forecast.latest())


@router.post("/forecast/train", response_model=ModelResponse, status_code=201, responses=ERRORS)
async def train(train: Annotated[TrainForecast, Depends(state.train)]) -> ModelResponse:
    return ModelResponse.of(await train.execute())


@router.get("/forecast/readings", response_model=ReadingsResponse, responses=ERRORS)
async def readings(
    reference: Annotated[ReferenceQueries, Depends(state.reference)],
    machine: Annotated[str | None, Query(max_length=16)] = None,
) -> ReadingsResponse:
    history = await reference.history()
    return ReadingsResponse(
        readings=[
            ReadingSchema.model_validate(r, from_attributes=True)
            for r in history.readings
            if machine is None or r.machine_id == machine
        ],
        events=[
            EventSchema.model_validate(e, from_attributes=True)
            for e in history.events
            if machine is None or e.machine_id == machine
        ],
    )
