import numpy as np

LEVEL_SPLIT = 0.5
EDGE_BAND = (0.25, 0.75)
MAX_TRANSIT_SHARE = 0.01
MIN_LEVEL_SHARE = 0.005
MIN_SEPARATION = 10.0
MIN_PULSES = 3


def rev_mark_rpm(volts: np.ndarray, rate: float) -> float | None:
    low, high = np.percentile(volts, [0.5, 99.5])
    span = float(high - low)
    if span <= 0:
        return None
    level = (volts - low) / span
    upper = level > LEVEL_SPLIT
    share_upper = float(np.mean(upper))
    if min(share_upper, 1.0 - share_upper) < MIN_LEVEL_SHARE:
        return None
    transit = float(np.mean((level > EDGE_BAND[0]) & (level < EDGE_BAND[1])))
    if transit > MAX_TRANSIT_SHARE:
        return None
    spread = max(float(np.std(volts[upper])), float(np.std(volts[~upper])), 1e-12)
    if span / spread < MIN_SEPARATION:
        return None
    rises = np.flatnonzero(np.diff(upper.astype(np.int8)) == 1)
    if len(rises) < MIN_PULSES:
        return None
    period = float(np.median(np.diff(rises)))
    return round(60.0 * rate / period, 1)
