import asyncio
import csv
import json
import sys
from bisect import bisect_left
from datetime import datetime, timedelta
from pathlib import Path

import numpy as np

from app.adapter.vibration.velocity import NumpyVelocityAnalyzer
from app.domain.vibration import ZONE_LIMITS_MM_S

ROOT = Path(__file__).resolve().parents[2]
REFERENCE = ROOT / "data" / "reference"
TELEMETRY = ROOT / "data" / "vibration" / "telemetry"
OUT = ROOT / "presentation" / "src"
RECORDS = [
    ("холостой ход", "MAHO-500-(02)"),
    ("новые пластины", "MAHO-500-(09-2)"),
    ("средний износ", "MAHO-500-(09-6)"),
    ("предельный износ", "MAHO-500-(10-1)"),
]
WINDOW = timedelta(hours=12)
HORIZON = timedelta(hours=24)
BINS = 8


def find(folder: Path, prefix: str) -> Path:
    return next(p for p in folder.iterdir() if p.name.startswith(prefix))


async def records() -> list[dict[str, object]]:
    analyzer = NumpyVelocityAnalyzer()
    result = []
    for label, prefix in RECORDS:
        path = find(TELEMETRY, prefix)
        analysis = await analyzer.analyze(path.name, path.read_bytes())
        channel = analysis.channels[0]
        rms = np.array([p.rms_mm_s for p in channel.points])
        step = max(1, len(rms) // 90)
        series = [round(float(rms[i : i + step].max()), 3) for i in range(0, len(rms), step)]
        result.append(
            {
                "label": label,
                "file": path.name,
                "rms": round(channel.rms_mm_s, 3),
                "zone": str(channel.zone),
                "windows": len(rms),
                "over_c": int((rms > ZONE_LIMITS_MM_S[1]).sum()),
                "over_d": int((rms > ZONE_LIMITS_MM_S[2]).sum()),
                "series": series,
            }
        )
    return result


def history() -> dict[str, object]:
    rows = list(csv.DictReader(find(REFERENCE, "!A08").open(encoding="utf-8-sig")))
    events = list(csv.DictReader(find(REFERENCE, "!A09").open(encoding="utf-8-sig")))
    failures: dict[str, list[datetime]] = {}
    for e in events:
        if e["event_type"] == "FAILURE":
            failures.setdefault(e["machine_id"], []).append(datetime.fromisoformat(e["started_at"]))
    by_machine: dict[str, list[dict[str, object]]] = {}
    for r in rows:
        by_machine.setdefault(r["machine_id"], []).append(
            {
                "at": datetime.fromisoformat(r["timestamp"]),
                "state": r["state"],
                "vibration": float(r["vibration_rms_mm_s"]),
                "temperature": float(r["spindle_temp_c"]),
                "load": float(r["spindle_load_pct"]),
            }
        )
    samples = []
    for machine, readings in by_machine.items():
        readings.sort(key=lambda r: r["at"])
        times = [r["at"] for r in readings]
        starts = sorted(failures.get(machine, []))
        for i, r in enumerate(readings):
            if r["state"] not in ("RUN", "IDLE"):
                continue
            lo = bisect_left(times, r["at"] - WINDOW)
            recent = [x for x in readings[lo : i + 1] if x["state"] in ("RUN", "IDLE")]
            if not recent:
                continue
            label = int(any(r["at"] < s <= r["at"] + HORIZON for s in starts))
            samples.append(
                {key: float(np.mean([x[key] for x in recent])) for key in ("vibration", "temperature", "load")}
                | {"label": label}
            )
    out: dict[str, object] = {"samples": len(samples), "positive": sum(s["label"] for s in samples)}
    for key in ("vibration", "temperature", "load"):
        values = np.array([s[key] for s in samples])
        labels = np.array([s["label"] for s in samples])
        edges = np.quantile(values, np.linspace(0, 1, BINS + 1))
        idx = np.clip(np.searchsorted(edges, values, side="right") - 1, 0, BINS - 1)
        out[key] = [
            {
                "low": round(float(edges[b]), 2),
                "high": round(float(edges[b + 1]), 2),
                "share": round(float(labels[idx == b].mean()), 3),
                "count": int((idx == b).sum()),
            }
            for b in range(BINS)
        ]
    return out


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    data = {
        "meta": {
            "method": "tools/w6_forecast.py: MAHO-500 telemetry through the backend velocity analyzer (channel 1, ГОСТ Р 72040.1 zones); A08/A09: 12 h trailing means of operating readings vs failure within 24 h, quintile bins",
            "date": "2026-12-06",
            "zones": list(ZONE_LIMITS_MM_S),
        },
        "records": asyncio.run(records()),
        "history": history(),
    }
    (OUT / "data" / "w6.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "core" / "js" / "w6-data.js").write_text(f"window.deckW6 = {json.dumps(data, ensure_ascii=False)}\n", encoding="utf-8")
    for r in data["records"]:
        print(r["label"], r["rms"], r["zone"], r["windows"], r["over_c"], r["over_d"], max(r["series"]))
    h = data["history"]
    print("samples", h["samples"], h["positive"])
    for key in ("vibration", "temperature", "load"):
        print(key, [(b["low"], b["high"], b["share"]) for b in h[key]])


if __name__ == "__main__":
    main()
