import argparse
import json
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.preprocessing import StandardScaler

from benchs.forecast.dataset import labelled_rows, load_history
from benchs.vibration.signals import Recording, load_recordings

WINDOW = 4096
TRAIN_SHARE = 0.7
THRESHOLD = 0.5
BASELINE_READINGS = 8


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("../data"))
    parser.add_argument("--out", type=Path, default=Path("../.local/vibration/metrics.json"))
    args = parser.parse_args()
    recordings = [
        r for r in load_recordings(args.data / "vibration" / "telemetry") if r.worn is not None
    ]
    baseline = _baseline_rms(recordings)
    train_x, train_y, hold_x, hold_y = _dat_windows(recordings, baseline)
    scaler = StandardScaler().fit(train_x)
    model = LogisticRegression(class_weight="balanced").fit(scaler.transform(train_x), train_y)
    dat_holdout = _score(hold_y, model.predict_proba(scaler.transform(hold_x))[:, 1])
    csv_x, csv_y, csv_raw = _csv_features(args.data)
    csv_check = _score(csv_y, model.predict_proba(scaler.transform(csv_x))[:, 1])
    csv_check["baseline_raw_rms_pr_auc"] = round(float(average_precision_score(csv_y, csv_raw)), 4)
    result = {
        "ran_at": datetime.now(UTC).isoformat(),
        "feature": "log(window vibration RMS / healthy baseline RMS)",
        "label_dat": "limit tool wear = 1, new and medium wear = 0",
        "label_csv": "FAILURE event within 24 h (A09)",
        "train_windows": len(train_y),
        "weight": float(model.coef_[0][0]),
        "dat_holdout_last_30pct": dat_holdout,
        "csv_synthetic_check": csv_check,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=1, ensure_ascii=False))
    print(json.dumps(result, indent=1, ensure_ascii=False))


def _window_rms(recording: Recording) -> np.ndarray:
    per_channel = []
    for signal in recording.channels:
        count = len(signal) // WINDOW
        windows = signal[: count * WINDOW].reshape(count, WINDOW)
        per_channel.append(windows.std(axis=1))
    return np.mean(per_channel, axis=0)


def _baseline_rms(recordings: list[Recording]) -> float:
    healthy = [r for r in recordings if "новые" in r.name]
    rms = _window_rms(healthy[0])
    return float(np.median(rms[: int(len(rms) * TRAIN_SHARE)]))


def _dat_windows(
    recordings: list[Recording], baseline: float
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    train_x, train_y, hold_x, hold_y = [], [], [], []
    for recording in recordings:
        feature = np.log(_window_rms(recording) / baseline)
        cut = int(len(feature) * TRAIN_SHARE)
        train_x.extend(feature[:cut])
        train_y.extend([recording.worn] * cut)
        hold_x.extend(feature[cut:])
        hold_y.extend([recording.worn] * (len(feature) - cut))
    return (
        np.array(train_x).reshape(-1, 1),
        np.array(train_y),
        np.array(hold_x).reshape(-1, 1),
        np.array(hold_y),
    )


def _csv_features(data: Path) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    rows = labelled_rows(load_history(data))
    seen: dict[str, list[float]] = {}
    features, labels, raw = [], [], []
    for row in rows:
        rms = max(row.values["vibration_rms_mm_s"], 1e-3)
        history = seen.setdefault(row.machine_id, [])
        if len(history) >= BASELINE_READINGS:
            features.append(np.log(rms / float(np.median(history))))
            labels.append(row.label)
            raw.append(rms)
        history.append(rms)
    return np.array(features).reshape(-1, 1), np.array(labels), np.array(raw)


def _score(labels: np.ndarray, probabilities: np.ndarray) -> dict[str, float]:
    predicted = probabilities >= THRESHOLD
    hits = int((predicted & (labels == 1)).sum())
    return {
        "size": len(labels),
        "positive": int(labels.sum()),
        "pr_auc": round(float(average_precision_score(labels, probabilities)), 4),
        "roc_auc": round(float(roc_auc_score(labels, probabilities)), 4),
        "precision_at_0_5": round(hits / max(int(predicted.sum()), 1), 4),
        "recall_at_0_5": round(hits / max(int(labels.sum()), 1), 4),
        "prevalence": round(float(labels.mean()), 4),
    }


if __name__ == "__main__":
    main()
