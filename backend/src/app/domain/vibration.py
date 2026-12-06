from dataclasses import dataclass
from enum import StrEnum

SENSITIVITY_V_PER_MS2 = 0.0039
BAND_HZ = (10.0, 1000.0)
ZONE_LIMITS_MM_S = (1.1, 2.8, 7.1)
CLIPPED_SHARE_LIMIT = 0.005
PLAUSIBLE_RMS_MM_S = 71.0


class Zone(StrEnum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"


class ChannelFault(StrEnum):
    ADC_CLIPPING = "adc_clipping"
    IMPLAUSIBLE_LEVEL = "implausible_level"


def zone_of(rms_mm_s: float) -> Zone:
    for limit, zone in zip(ZONE_LIMITS_MM_S, (Zone.A, Zone.B, Zone.C), strict=True):
        if rms_mm_s <= limit:
            return zone
    return Zone.D


def fault_of(clipped_share: float, rms_mm_s: float) -> ChannelFault | None:
    if clipped_share > CLIPPED_SHARE_LIMIT:
        return ChannelFault.ADC_CLIPPING
    if rms_mm_s > PLAUSIBLE_RMS_MM_S:
        return ChannelFault.IMPLAUSIBLE_LEVEL
    return None


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityPoint:
    time_s: float
    rms_mm_s: float
    peak_mm_s: float
    crest: float
    anomaly: float | None
    alarm: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class NormModel:
    method: str
    reference: str | None
    train_until_s: float
    calibration_until_s: float
    alarm_level: float
    expected_alarm_share: float
    alarm_share: float


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityChannel:
    index: int
    rms_mm_s: float
    peak_mm_s: float
    crest: float
    zone: Zone | None
    fault: ChannelFault | None
    clipped_share: float
    points: tuple[VelocityPoint, ...]
    norm: NormModel | None


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityAnalysis:
    name: str
    sample_rate_hz: float
    duration_s: float
    window_s: float
    band_hz: tuple[float, float]
    channels: tuple[VelocityChannel, ...]
