import argparse
import json
import warnings
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path

import numpy as np

from benchs.vibration.cleaning import (
    CleaningReport,
    Window,
    clean_windows,
    common_steps,
    idle_reference,
    raw_windows,
    requantized_windows,
)
from benchs.vibration.evaluation import Table, cross_validate, holdout, holdout_split
from benchs.vibration.features import adc_features, window_features
from benchs.vibration.models import MODELS
from benchs.vibration.signals import load_recordings
from benchs.vibration.trends import monotone_trends, permuted

FEATURE_SETS = {
    "gost": ("accel_rms", "velocity_rms", "displacement", "crest", "kurtosis", "skewness"),
    "spectrum": ("over_spindle", "centroid", "flatness", "high_to_low"),
    "envelope": ("envelope",),
    "all": ("",),
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("../data/vibration/telemetry"))
    parser.add_argument("--out", type=Path, default=Path("../.local/vibration/dat_models.json"))
    parser.add_argument("--models", nargs="*", default=list(MODELS))
    args = parser.parse_args()
    warnings.simplefilter("ignore")
    recordings = load_recordings(args.data)
    idle = next(r for r in recordings if r.idle and r.machine == "MAHO-500")
    labelled = [r for r in recordings if r.stage is not None]
    steps = common_steps(recordings)
    idle_rms, idle_psd = idle_reference(idle, steps)
    report = CleaningReport(common_step_v=steps, idle_rms_ms2=idle_rms.round(3).tolist())
    clean = [w for r in labelled for w in clean_windows(r, steps, idle_rms, report)]
    raw = [w for r in labelled for w in raw_windows(r, len(steps))]
    requantized = [w for r in labelled for w in requantized_windows(r, steps)]
    controls = {
        "control_adc_raw": _table(raw, adc_features),
        "control_adc_after_cleaning": _table(requantized, adc_features),
    }
    uncleaned = _table(raw, lambda w: window_features(w, None))
    cleaned = _table(clean, lambda w: window_features(w, idle_psd))
    results = []
    for label, table in controls.items():
        results.append(_run("logistic_l2", label, table))
    for model in args.models:
        results.append(_run(model, "uncleaned_all", uncleaned))
        for feature_set, keys in FEATURE_SETS.items():
            results.append(_run(model, f"clean_{feature_set}", _subset(cleaned, keys)))
        print(f"done {model}", flush=True)
    ranked = sorted(
        (r for r in results if r["features"].startswith("clean_")),
        key=lambda r: (-r["cv"]["macro_f1"], -r["cv"]["limit_pr_auc"], -r["cv"]["c_index"]),
    )
    best_keys = FEATURE_SETS[ranked[0]["features"].removeprefix("clean_")]
    control = _run(
        str(ranked[0]["model"]), "control_permuted_stages", permuted(_subset(cleaned, best_keys))
    )
    results.append(control)
    output = {
        "ran_at": datetime.now(UTC).isoformat(),
        "windows_clean": _counts(cleaned),
        "windows_uncleaned": _counts(uncleaned),
        "cleaning": asdict(report),
        "best": ranked[0],
        "trends": monotone_trends(cleaned),
        "results": results,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(output, indent=1, ensure_ascii=False))
    print(json.dumps({k: output[k] for k in ("windows_clean", "cleaning")}, ensure_ascii=False))
    for result in [*results[:2], control, *ranked]:
        print(_line(result))
    for trend in output["trends"]:
        print(trend)


def _table(windows: list[Window], extract: object) -> Table:
    rows = [extract(w) for w in windows]  # type: ignore[operator]
    names = tuple(sorted(rows[0]))
    return Table(
        recording=np.array([w.recording for w in windows]),
        position=np.array([w.index for w in windows]),
        stage=np.array([w.stage for w in windows]),
        x=np.nan_to_num(np.array([[row[n] for n in names] for row in rows], dtype=float)),
        names=names,
    )


def _subset(table: Table, keys: tuple[str, ...]) -> Table:
    chosen = [i for i, name in enumerate(table.names) if any(k in name for k in keys)]
    return Table(
        recording=table.recording,
        position=table.position,
        stage=table.stage,
        x=table.x[:, chosen],
        names=tuple(table.names[i] for i in chosen),
    )


def _run(model: str, features: str, table: Table) -> dict[str, object]:
    dev, test = holdout_split(table)
    return {
        "model": model,
        "features": features,
        "feature_count": len(table.names),
        "cv": asdict(cross_validate(MODELS[model], table, np.flatnonzero(dev))),
        "holdout": asdict(holdout(MODELS[model], table, dev, test)),
    }


def _counts(table: Table) -> dict[str, int]:
    names, counts = np.unique(table.recording, return_counts=True)
    return {str(n): int(c) for n, c in zip(names, counts, strict=True)}


def _line(result: dict[str, object]) -> str:
    cv, final = result["cv"], result["holdout"]
    return (
        f"{result['features']:<26}{result['model']:<24}"
        f"cv f1 {cv['macro_f1']:.3f} bacc {cv['balanced_accuracy']:.3f} "  # type: ignore[index]
        f"limPR {cv['limit_pr_auc']:.3f} C {cv['c_index']:.3f} | "  # type: ignore[index]
        f"hold f1 {final['macro_f1']:.3f} limPR {final['limit_pr_auc']:.3f} "  # type: ignore[index]
        f"C {final['c_index']:.3f} n={final['size']}"  # type: ignore[index]
    )


if __name__ == "__main__":
    main()
