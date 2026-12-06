import asyncio
from collections.abc import Sequence
from dataclasses import replace
from datetime import datetime, timedelta, timezone

from app.domain.day_ahead import day_ahead_samples
from app.domain.errors import ForecastNotTrained
from app.domain.forecast import by_machine, level_of
from app.domain.reference import Reading
from app.domain.report import MachineRisk
from app.domain.vibration_level import level_features_at, level_samples
from app.usecase.dto import StoredModel
from app.usecase.interface import (
    Clock,
    FailureExamples,
    ForecastTrainer,
    Logger,
    UnitOfWorkFactory,
)

SPLIT_AT = datetime(2026, 11, 19, tzinfo=timezone(timedelta(hours=3)))
HORIZON = timedelta(hours=24)
DAY_AHEAD_FOLDS = tuple(SPLIT_AT - timedelta(days=7 * n) for n in (3, 2, 1, 0))


class TrainForecast:
    def __init__(
        self,
        uow: UnitOfWorkFactory,
        trainer: ForecastTrainer,
        examples: FailureExamples,
        clock: Clock,
        logger: Logger,
    ) -> None:
        self._uow = uow
        self._trainer = trainer
        self._examples = examples
        self._clock = clock
        self._logger = logger

    async def execute(self) -> StoredModel:
        async with self._uow() as uow:
            history = await uow.machine_data.history()
        if not history.readings:
            raise ForecastNotTrained("No machine readings loaded; run the seed command")
        known_until = max(r.taken_at for r in history.readings)
        train = await asyncio.to_thread(self._examples.examples)
        samples = level_samples(history.readings, history.events, HORIZON, known_until)
        test = [s for s in samples if s.label is not None]
        trained = await self._trainer.fit(train, test)
        day_ahead = await self._trainer.walk_forward(
            day_ahead_samples(history.readings, history.events, known_until), DAY_AHEAD_FOLDS
        )
        now = self._clock()
        stored = StoredModel(
            version=f"ims-{now:%Y%m%d%H%M%S}",
            trained_at=now,
            model=trained.model,
            metrics=replace(trained.metrics, day_ahead=day_ahead),
            test_points=trained.test_points,
        )
        async with self._uow() as uow:
            await uow.models.save(stored)
            await uow.commit()
        self._logger.info(
            "forecast_trained",
            version=stored.version,
            metric=stored.metrics.metric_value,
            train=stored.metrics.train_size,
            test=stored.metrics.test_size,
        )
        return stored


class ForecastQueries:
    def __init__(self, uow: UnitOfWorkFactory) -> None:
        self._uow = uow

    async def latest(self) -> StoredModel:
        async with self._uow() as uow:
            model = await uow.models.latest()
        if model is None:
            raise ForecastNotTrained()
        return model


def predict_risks(
    stored: StoredModel,
    readings: Sequence[Reading],
    at: datetime,
    horizon_h: int,
) -> tuple[MachineRisk, ...]:
    grouped = by_machine([r for r in readings if r.taken_at <= at])
    risks: list[MachineRisk] = []
    for machine_id in sorted(grouped):
        history = grouped[machine_id]
        if not history:
            continue
        features = level_features_at(history, len(history) - 1)
        if features is None:
            continue
        probability = stored.model.probability(features)
        drivers = tuple(
            (name, round(value, 3))
            for name, value in stored.model.contributions(features)[:3]
            if value > 0
        )
        risks.append(
            MachineRisk(
                machine_id=machine_id,
                computed_at=at,
                horizon_h=horizon_h,
                probability=round(probability, 4),
                level=level_of(probability).value,
                drivers=drivers,
                last_reading_at=history[-1].taken_at,
                used_readings=len(history),
            )
        )
    return tuple(risks)
