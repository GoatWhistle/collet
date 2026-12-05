from collections.abc import Callable
from dataclasses import dataclass

import numpy as np
from lifelines.utils import concordance_index
from sklearn.metrics import (
    average_precision_score,
    balanced_accuracy_score,
    f1_score,
    roc_auc_score,
)

from benchs.vibration.models import STAGES, StageModel

HOLDOUT_SHARE = 0.2
FOLDS = 4
PURGE = 1
LIMIT_STAGE = 2


@dataclass(frozen=True, slots=True, kw_only=True)
class Table:
    recording: np.ndarray
    position: np.ndarray
    stage: np.ndarray
    x: np.ndarray
    names: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class Scores:
    size: int
    macro_f1: float
    balanced_accuracy: float
    limit_roc_auc: float
    limit_pr_auc: float
    c_index: float


def holdout_split(table: Table) -> tuple[np.ndarray, np.ndarray]:
    dev = np.zeros(len(table.stage), dtype=bool)
    test = np.zeros_like(dev)
    for name in np.unique(table.recording):
        rows = np.flatnonzero(table.recording == name)
        rows = rows[np.argsort(table.position[rows])]
        cut = round(len(rows) * (1 - HOLDOUT_SHARE))
        dev[rows[: cut - PURGE]] = True
        test[rows[cut:]] = True
    return dev, test


def blocked_folds(table: Table, rows: np.ndarray) -> list[tuple[np.ndarray, np.ndarray]]:
    blocks = np.full(len(table.stage), -1)
    for name in np.unique(table.recording[rows]):
        mine = rows[table.recording[rows] == name]
        mine = mine[np.argsort(table.position[mine])]
        for fold, part in enumerate(np.array_split(mine, FOLDS)):
            blocks[part] = fold
    folds = []
    for fold in range(FOLDS):
        test = rows[blocks[rows] == fold]
        near = np.zeros(len(table.stage), dtype=bool)
        for row in test:
            same = (table.recording == table.recording[row]) & (
                np.abs(table.position - table.position[row]) <= PURGE
            )
            near |= same
        train = rows[(blocks[rows] != fold) & ~near[rows]]
        folds.append((train, test))
    return folds


def cross_validate(build: Callable[[], StageModel], table: Table, rows: np.ndarray) -> Scores:
    probabilities = np.zeros((len(table.stage), STAGES))
    for train, test in blocked_folds(table, rows):
        model = build().fit(table.x[train], table.stage[train])
        probabilities[test] = model.stage_probabilities(table.x[test])
    return score(table.stage[rows], probabilities[rows])


def holdout(
    build: Callable[[], StageModel], table: Table, dev: np.ndarray, test: np.ndarray
) -> Scores:
    model = build().fit(table.x[dev], table.stage[dev])
    return score(table.stage[test], model.stage_probabilities(table.x[test]))


def score(stage: np.ndarray, probabilities: np.ndarray) -> Scores:
    predicted = probabilities.argmax(axis=1)
    limit = (stage == LIMIT_STAGE).astype(int)
    expected = probabilities @ np.arange(STAGES)
    return Scores(
        size=len(stage),
        macro_f1=round(float(f1_score(stage, predicted, average="macro")), 4),
        balanced_accuracy=round(float(balanced_accuracy_score(stage, predicted)), 4),
        limit_roc_auc=round(float(roc_auc_score(limit, probabilities[:, LIMIT_STAGE])), 4),
        limit_pr_auc=round(float(average_precision_score(limit, probabilities[:, LIMIT_STAGE])), 4),
        c_index=round(float(concordance_index(STAGES - stage, -expected)), 4),
    )
