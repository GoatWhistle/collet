from collections.abc import Callable
from dataclasses import dataclass
from typing import Protocol

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
from lifelines import CoxPHFitter, WeibullAFTFitter
from lightgbm import LGBMClassifier
from sklearn.decomposition import PCA
from sklearn.ensemble import (
    ExtraTreesClassifier,
    HistGradientBoostingClassifier,
    RandomForestClassifier,
)
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

STAGES = 3
SEED = 7
SURVIVAL_COMPONENTS = 4


class StageModel(Protocol):
    def fit(self, x: np.ndarray, stage: np.ndarray) -> "StageModel": ...

    def stage_probabilities(self, x: np.ndarray) -> np.ndarray: ...


@dataclass(slots=True)
class Classifier:
    build: Callable[[], object]
    model: object | None = None

    def fit(self, x: np.ndarray, stage: np.ndarray) -> "Classifier":
        self.model = self.build()
        self.model.fit(x, stage)  # type: ignore[attr-defined]
        return self

    def stage_probabilities(self, x: np.ndarray) -> np.ndarray:
        return np.asarray(self.model.predict_proba(x))  # type: ignore[union-attr]


@dataclass(slots=True)
class Survival:
    kind: str
    reduce: Pipeline | None = None
    fitter: CoxPHFitter | WeibullAFTFitter | None = None
    times: np.ndarray | None = None

    def fit(self, x: np.ndarray, stage: np.ndarray) -> "Survival":
        self.reduce = make_pipeline(
            StandardScaler(), PCA(n_components=SURVIVAL_COMPONENTS, random_state=SEED)
        )
        frame = self._frame(self.reduce.fit_transform(x))
        frame["duration"] = STAGES - stage
        frame["event"] = 1
        self.fitter = (
            CoxPHFitter(penalizer=0.1) if self.kind == "cox" else WeibullAFTFitter(penalizer=0.1)
        )
        self.fitter.fit(frame, duration_col="duration", event_col="event")
        return self

    def stage_probabilities(self, x: np.ndarray) -> np.ndarray:
        frame = self._frame(self.reduce.transform(x))  # type: ignore[union-attr]
        steps = np.arange(STAGES + 1, dtype=float)
        survival = np.asarray(
            self.fitter.predict_survival_function(frame, times=steps)  # type: ignore[union-attr]
        ).T
        density = np.clip(survival[:, :-1] - survival[:, 1:], 1e-9, None)
        density[:, -1] += np.clip(survival[:, -1], 0, None)
        by_duration = density / density.sum(axis=1, keepdims=True)
        return by_duration[:, ::-1]

    @staticmethod
    def _frame(components: np.ndarray) -> pd.DataFrame:
        return pd.DataFrame(components, columns=[f"pc{i}" for i in range(components.shape[1])])


def _scaled(estimator: object) -> Callable[[], object]:
    return lambda: make_pipeline(StandardScaler(), estimator)


MODELS: dict[str, Callable[[], StageModel]] = {
    "logistic_l2": lambda: Classifier(_scaled(LogisticRegression(C=0.1, max_iter=5000))),
    "logistic_l1": lambda: Classifier(
        _scaled(LogisticRegression(C=0.3, l1_ratio=1.0, solver="saga", max_iter=20000))
    ),
    "svm_rbf": lambda: Classifier(_scaled(SVC(C=1.0, probability=True, random_state=SEED))),
    "knn_7": lambda: Classifier(_scaled(KNeighborsClassifier(n_neighbors=7))),
    "random_forest": lambda: Classifier(
        lambda: RandomForestClassifier(n_estimators=500, min_samples_leaf=2, random_state=SEED)
    ),
    "extra_trees": lambda: Classifier(
        lambda: ExtraTreesClassifier(n_estimators=500, min_samples_leaf=2, random_state=SEED)
    ),
    "hist_gradient_boosting": lambda: Classifier(
        lambda: HistGradientBoostingClassifier(
            max_depth=3, learning_rate=0.05, max_iter=200, random_state=SEED
        )
    ),
    "lightgbm": lambda: Classifier(
        lambda: LGBMClassifier(
            n_estimators=300,
            learning_rate=0.03,
            num_leaves=7,
            min_child_samples=5,
            subsample=0.8,
            subsample_freq=1,
            colsample_bytree=0.5,
            random_state=SEED,
            verbose=-1,
        )
    ),
    "catboost": lambda: Classifier(
        lambda: CatBoostClassifier(
            iterations=400,
            depth=4,
            learning_rate=0.05,
            random_seed=SEED,
            verbose=0,
            allow_writing_files=False,
        )
    ),
    "survival_cox_ph": lambda: Survival("cox"),
    "survival_weibull_aft": lambda: Survival("weibull"),
}
