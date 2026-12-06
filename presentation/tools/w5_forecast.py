import asyncio
import json
import sys
from dataclasses import asdict
from pathlib import Path

from app.adapter.casefiles.reader import CaseFiles
from app.adapter.ml.sklearn_forecast import SklearnForecastTrainer
from app.domain.forecast import FEATURE_NAMES, build_samples
from app.usecase.forecast import HORIZON, SPLIT_AT

ROOT = Path(__file__).resolve().parents[2]
REFERENCE = ROOT / "data" / "reference"
OUT = ROOT / "presentation" / "src" / "data"
SOURCE = "presentation/src/data/w5.json"


def find(prefix: str) -> Path:
    return next(p for p in REFERENCE.iterdir() if p.name.startswith(prefix))


async def train() -> dict[str, object]:
    files = CaseFiles()
    readings = files.readings(find("!A08").read_bytes())
    events = files.events(find("!A09").read_bytes())
    known_until = max(r.taken_at for r in readings)
    samples = build_samples(readings, events, HORIZON, known_until)
    train_set = [s for s in samples if s.label is not None and s.taken_at + HORIZON <= SPLIT_AT]
    test_set = [s for s in samples if s.label is not None and s.taken_at >= SPLIT_AT]
    trained = await SklearnForecastTrainer().fit(train_set, test_set)
    failures = sorted(
        (e for e in events if e.event_type == "FAILURE" and e.started_at >= SPLIT_AT),
        key=lambda e: e.started_at,
    )
    alarms = [(m, at) for m, at, p, _ in trained.test_points if p >= trained.metrics.threshold]
    caught = []
    for e in failures:
        early = [at for m, at in alarms if m == e.machine_id and e.started_at - HORIZON <= at < e.started_at]
        lead = (e.started_at - min(early)).total_seconds() / 3600 if early else None
        caught.append({"machine_id": e.machine_id, "started_at": e.started_at.isoformat(), "lead_h": lead})
    false_alarms = sum(1 for _, _, p, label in trained.test_points if p >= trained.metrics.threshold and not label)
    weights = sorted(zip(FEATURE_NAMES, trained.model.weights, strict=True), key=lambda item: -abs(item[1]))
    return {
        "metrics": asdict(trained.metrics),
        "weights": [{"feature": name, "weight": round(value, 4)} for name, value in weights],
        "features": len(FEATURE_NAMES),
        "failures": caught,
        "false_alarms": false_alarms,
        "readings": len(readings),
        "events": len(events),
    }


def number(value: object, note: str, digits: int | None = None) -> dict[str, object]:
    row: dict[str, object] = {"value": value, "source": SOURCE, "note": note}
    if digits is not None:
        row["digits"] = digits
    return row


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    data = asyncio.run(train())
    data["meta"] = {
        "method": "tools/w5_forecast.py trains the branch forecast (SklearnForecastTrainer, build_samples, SPLIT_AT, HORIZON) on A08/A09 case files",
        "date": "2026-12-06",
    }
    (OUT / "w5.json").write_text(json.dumps(data, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    m = data["metrics"]
    numbers = {
        "w5_pr_auc": number(m["metric_value"], "PR-AUC on the test period, branch code", 3),
        "w5_roc_auc": number(m["roc_auc"], "ROC-AUC on the test period, branch code", 3),
        "w5_baseline": number(m["baseline_value"], "PR-AUC of raw vibration RMS as the score", 3),
        "w5_precision": number(m["precision_at_threshold"], "Precision at threshold 0.5", 2),
        "w5_recall": number(m["recall_at_threshold"], "Recall at threshold 0.5", 2),
        "w5_threshold": number(m["threshold"], "Decision threshold", 1),
        "w5_test_size": number(m["test_size"], "Test windows"),
        "w5_test_positive": number(m["test_positive"], "Test windows followed by a failure within 24 h"),
        "w5_train_size": number(m["train_size"], "Train windows"),
        "w5_features": number(data["features"], "Model features"),
        "w5_failures": number(len(data["failures"]), "FAILURE events in A09 during the test period"),
        "w5_caught": number(sum(1 for f in data["failures"] if f["lead_h"] is not None), "Test failures with an alarm (p >= 0.5) within 24 h before the start"),
        "w5_lead_min_h": number(round(min(f["lead_h"] for f in data["failures"] if f["lead_h"] is not None)), "Shortest warning lead time over caught test failures, hours"),
        "w5_false_alarms": number(data["false_alarms"], "Test windows with p >= 0.5 but no failure within 24 h"),
    }
    (OUT / "numbers.w5.json").write_text(json.dumps(numbers, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(m, ensure_ascii=False, default=str))
    print(json.dumps(data["failures"], ensure_ascii=False), data["false_alarms"])


if __name__ == "__main__":
    main()
