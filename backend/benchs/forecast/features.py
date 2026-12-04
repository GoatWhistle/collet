import math
from collections.abc import Sequence
from statistics import fmean, pstdev

from app.domain.forecast import FEATURE_NAMES, features_at
from app.domain.reference import MachineEvent, Reading

RUN = "RUN"
LAGS = (1, 2, 3, 4, 5, 6, 7)
STREAK_LEVELS = (2, 3, 4)


def wide_features(
    history: Sequence[Reading], index: int, events: Sequence[MachineEvent]
) -> dict[str, float]:
    current = history[index]
    values = dict(zip(FEATURE_NAMES, features_at(history, index, events), strict=True))
    day = history[max(0, index - 7) : index + 1]
    half = history[max(0, index - 3) : index + 1]
    run = float(current.state == RUN)
    hour = current.taken_at.hour + current.taken_at.minute / 60
    vib = [r.vibration_rms_mm_s for r in day]
    temp = [r.spindle_temp_c for r in day]
    warn = [float(r.warning_count) for r in day]
    values.update(
        {
            "is_run": run,
            "vibration_run": current.vibration_rms_mm_s * run,
            "vibration_idle": current.vibration_rms_mm_s * (1 - run),
            "temp_run": current.spindle_temp_c * run,
            "temp_idle": current.spindle_temp_c * (1 - run),
            "hour_sin": math.sin(2 * math.pi * hour / 24),
            "hour_cos": math.cos(2 * math.pi * hour / 24),
            "vibration_max_24h": max(vib),
            "vibration_min_24h": min(vib),
            "vibration_std_24h": pstdev(vib),
            "temp_max_24h": max(temp),
            "temp_min_24h": min(temp),
            "temp_std_24h": pstdev(temp),
            "warnings_max_24h": max(warn),
            "warnings_min_24h": min(warn),
            "warnings_sum_24h": sum(warn),
            "vibration_mean_12h": fmean(r.vibration_rms_mm_s for r in half),
            "temp_mean_12h": fmean(r.spindle_temp_c for r in half),
            "warnings_mean_12h": fmean(float(r.warning_count) for r in half),
            "vibration_min_12h": min(r.vibration_rms_mm_s for r in half),
            "warnings_min_12h": min(float(r.warning_count) for r in half),
            "vibration_slope_24h": _slope(vib),
            "temp_slope_24h": _slope(temp),
            "warnings_slope_24h": _slope(warn),
        }
    )
    for lag in LAGS:
        past = history[max(0, index - lag)]
        values[f"vibration_lag{lag}"] = past.vibration_rms_mm_s
        values[f"temp_lag{lag}"] = past.spindle_temp_c
        values[f"warnings_lag{lag}"] = float(past.warning_count)
        values[f"run_lag{lag}"] = float(past.state == RUN)
    for level in STREAK_LEVELS:
        values[f"warning_streak_ge{level}"] = float(_streak(history, index, level))
    return values


def _slope(series: Sequence[float]) -> float:
    count = len(series)
    if count < 2:
        return 0.0
    mean_x = (count - 1) / 2
    mean_y = fmean(series)
    spread = sum((x - mean_x) ** 2 for x in range(count))
    return sum((x - mean_x) * (y - mean_y) for x, y in enumerate(series)) / spread


def _streak(history: Sequence[Reading], index: int, level: int) -> int:
    length = 0
    while index - length >= 0 and history[index - length].warning_count >= level:
        length += 1
    return length


BASE = FEATURE_NAMES[:11]
STATE = ("is_run", "vibration_run", "vibration_idle", "temp_run", "temp_idle")
CLOCK = ("hour_sin", "hour_cos")
SPREAD = (
    "vibration_max_24h",
    "vibration_min_24h",
    "vibration_std_24h",
    "temp_max_24h",
    "temp_min_24h",
    "temp_std_24h",
    "warnings_max_24h",
    "warnings_min_24h",
    "warnings_sum_24h",
)
HALF_DAY = (
    "vibration_mean_12h",
    "temp_mean_12h",
    "warnings_mean_12h",
    "vibration_min_12h",
    "warnings_min_12h",
)
SLOPES = ("vibration_slope_24h", "temp_slope_24h", "warnings_slope_24h")
LAGGED = tuple(
    f"{name}_lag{lag}" for lag in LAGS for name in ("vibration", "temp", "warnings", "run")
)
STREAKS = tuple(f"warning_streak_ge{level}" for level in STREAK_LEVELS)
INSTANT = BASE[:4]

FEATURE_SETS: dict[str, tuple[str, ...]] = {
    "instant": INSTANT,
    "base": BASE,
    "base_no_gaps": BASE[:9],
    "base+state": BASE + STATE,
    "base+clock": BASE + CLOCK,
    "base+spread": BASE + SPREAD,
    "base+half": BASE + HALF_DAY,
    "base+slopes": BASE + SLOPES,
    "base+streak3": (*BASE, "warning_streak_ge3"),
    "base+streaks": BASE + STREAKS,
    "base+lags": BASE + LAGGED,
    "base+state+streaks": BASE + STATE + STREAKS,
    "base+state+clock+streaks": BASE + STATE + CLOCK + STREAKS,
    "base+state+spread+half": BASE + STATE + SPREAD + HALF_DAY,
    "lags_only": INSTANT + ("is_run",) + LAGGED,
    "all": BASE + STATE + CLOCK + SPREAD + HALF_DAY + SLOPES + LAGGED + STREAKS,
    "product": FEATURE_NAMES,
    "all_no_clock": BASE + STATE + SPREAD + HALF_DAY + SLOPES + LAGGED + STREAKS,
}
