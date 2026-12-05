from dataclasses import asdict
from datetime import datetime
from typing import Any

from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg.types.json import Jsonb

from app.domain.forecast import LogisticModel
from app.usecase.dto import DayAheadFold, DayAheadMetrics, ModelMetrics, StoredModel

INSERT_MODEL = """
INSERT INTO forecast_model (version, trained_at, model, metrics, test_points)
VALUES (%s, %s, %s, %s, %s)
ON CONFLICT (version) DO NOTHING
"""
SELECT_LATEST = """
SELECT version, trained_at, model, metrics, test_points
FROM forecast_model ORDER BY trained_at DESC, version DESC LIMIT 1
"""


class PostgresForecastModelRepository:
    def __init__(self, connection: AsyncConnection[DictRow]) -> None:
        self._db = connection

    async def save(self, model: StoredModel) -> None:
        points = [[m, at.isoformat(), p, label] for m, at, p, label in model.test_points]
        async with self._db.cursor() as cur:
            await cur.execute(
                INSERT_MODEL,
                (
                    model.version,
                    model.trained_at,
                    Jsonb(asdict(model.model)),
                    Jsonb(asdict(model.metrics)),
                    Jsonb(points),
                ),
            )

    async def latest(self) -> StoredModel | None:
        async with self._db.cursor() as cur:
            await cur.execute(SELECT_LATEST)
            row = await cur.fetchone()
        if row is None:
            return None
        raw = row["model"]
        return StoredModel(
            version=row["version"],
            trained_at=row["trained_at"],
            model=LogisticModel(
                feature_names=tuple(raw["feature_names"]),
                means=tuple(raw["means"]),
                scales=tuple(raw["scales"]),
                weights=tuple(raw["weights"]),
                bias=float(raw["bias"]),
            ),
            metrics=_metrics(row["metrics"]),
            test_points=tuple(
                (str(m), datetime.fromisoformat(at), float(p), int(label))
                for m, at, p, label in row["test_points"]
            ),
        )


def _metrics(raw: dict[str, Any]) -> ModelMetrics:
    fields = {k: v for k, v in raw.items() if k != "day_ahead"}
    day_ahead = raw.get("day_ahead")
    if not isinstance(day_ahead, dict):
        return ModelMetrics(**fields)
    folds = tuple(DayAheadFold(**f) for f in day_ahead["folds"])
    rest = {k: v for k, v in day_ahead.items() if k != "folds"}
    return ModelMetrics(**fields, day_ahead=DayAheadMetrics(**rest, folds=folds))
