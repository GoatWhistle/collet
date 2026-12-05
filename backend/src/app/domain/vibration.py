from dataclasses import dataclass
from enum import StrEnum

SENSITIVITY_V_PER_MS2 = 0.0039
BAND_HZ = (10.0, 1000.0)
ZONE_LIMITS_MM_S = (1.1, 2.8, 7.1)


class Zone(StrEnum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"


def zone_of(rms_mm_s: float) -> Zone:
    for limit, zone in zip(ZONE_LIMITS_MM_S, (Zone.A, Zone.B, Zone.C), strict=True):
        if rms_mm_s <= limit:
            return zone
    return Zone.D


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityPoint:
    time_s: float
    rms_mm_s: float
    peak_mm_s: float
    crest: float


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityChannel:
    index: int
    rms_mm_s: float
    peak_mm_s: float
    crest: float
    zone: Zone
    points: tuple[VelocityPoint, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityAnalysis:
    name: str
    sample_rate_hz: float
    duration_s: float
    window_s: float
    band_hz: tuple[float, float]
    channels: tuple[VelocityChannel, ...]
