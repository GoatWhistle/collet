import asyncio
from collections.abc import Sequence

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.preprocessing import StandardScaler

from app.domain.errors import ForecastNotTrained
from app.domain.forecast import FEATURE_NAMES, LogisticModel, Sample
from app.usecase.dto import ModelMetrics, TrainedModel

THRESHOLD = 0.5
INVERSE_REGULARIZATION = 10.0
VIBRATION_FEATURE = FEATURE_NAMES.index("vibration_rms_mm_s")


class SklearnForecastTrainer:
    async def fit(self, train: Sequence[Sample], test: Sequence[Sample]) -> TrainedModel:
        return await asyncio.to_thread(_fit, list(train), list(test))


def _fit(train: list[Sample], test: list[Sample]) -> TrainedModel:
    train_y = np.array([s.label or 0 for s in train])
    test_y = np.array([s.label or 0 for s in test])
    if len(set(train_y.tolist())) < 2 or len(set(test_y.tolist())) < 2:
        raise ForecastNotTrained("Train and test periods need both failure and normal windows")
    train_x = np.array([s.features for s in train], dtype=float)
    test_x = np.array([s.features for s in test], dtype=float)
    scaler = StandardScaler().fit(train_x)
    classifier = LogisticRegression(
        C=INVERSE_REGULARIZATION, class_weight="balanced", max_iter=20000
    )
    classifier.fit(scaler.transform(train_x), train_y)
    probabilities = classifier.predict_proba(scaler.transform(test_x))[:, 1]
    predicted = probabilities >= THRESHOLD
    true_positive = int((predicted & (test_y == 1)).sum())
    model = LogisticModel(
        feature_names=FEATURE_NAMES,
        means=tuple(float(v) for v in scaler.mean_),
        scales=tuple(float(v) for v in scaler.scale_),
        weights=tuple(float(v) for v in classifier.coef_[0]),
        bias=float(classifier.intercept_[0]),
    )
    metrics = ModelMetrics(
        metric_name="pr_auc",
        metric_value=round(float(average_precision_score(test_y, probabilities)), 4),
        roc_auc=round(float(roc_auc_score(test_y, probabilities)), 4),
        baseline_value=round(
            float(average_precision_score(test_y, test_x[:, VIBRATION_FEATURE])), 4
        ),
        precision_at_threshold=round(true_positive / max(int(predicted.sum()), 1), 4),
        recall_at_threshold=round(true_positive / max(int(test_y.sum()), 1), 4),
        threshold=THRESHOLD,
        train_size=len(train),
        train_positive=int(train_y.sum()),
        test_size=len(test),
        test_positive=int(test_y.sum()),
        train_period=_period(train),
        test_period=_period(test),
    )
    points = tuple(
        (s.machine_id, s.taken_at, round(float(p), 4), int(s.label or 0))
        for s, p in zip(test, probabilities, strict=True)
    )
    return TrainedModel(model=model, metrics=metrics, test_points=points)


def _period(samples: list[Sample]) -> str:
    start = min(s.taken_at for s in samples)
    end = max(s.taken_at for s in samples)
    return f"{start.isoformat()}/{end.isoformat()}"
