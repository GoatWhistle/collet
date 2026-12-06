from dataclasses import dataclass
from enum import StrEnum

SENSITIVITY_V_PER_MS2 = 0.0039
BAND_HZ = (10.0, 1000.0)
ENVELOPE_BAND_HZ = (500.0, 5000.0)
ENVELOPE_MAX_HZ = 500.0
ZONE_LIMITS_MM_S = (1.1, 2.8, 7.1)
PLAUSIBLE_RMS_MM_S = 71.0


class Zone(StrEnum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"


class ChannelKind(StrEnum):
    VIBRATION = "vibration"
    REV_MARK = "rev_mark"


class ChannelFault(StrEnum):
    IMPLAUSIBLE_LEVEL = "implausible_level"


def zone_of(rms_mm_s: float) -> Zone:
    for limit, zone in zip(ZONE_LIMITS_MM_S, (Zone.A, Zone.B, Zone.C), strict=True):
        if rms_mm_s <= limit:
            return zone
    return Zone.D


def fault_of(rms_mm_s: float) -> ChannelFault | None:
    return ChannelFault.IMPLAUSIBLE_LEVEL if rms_mm_s > PLAUSIBLE_RMS_MM_S else None


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityPoint:
    time_s: float
    rms_mm_s: float
    peak_mm_s: float
    crest: float


@dataclass(frozen=True, slots=True, kw_only=True)
class Spectrum:
    frequency_hz: tuple[float, ...]
    amplitude: tuple[float, ...]
    resolution_hz: float


@dataclass(frozen=True, slots=True, kw_only=True)
class EnvelopeSpectrum:
    band_hz: tuple[float, float]
    frequency_hz: tuple[float, ...]
    amplitude: tuple[float, ...]
    resolution_hz: float
    floor: float


@dataclass(frozen=True, slots=True, kw_only=True)
class ZoneShares:
    A: float
    B: float
    C: float
    D: float


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityChannel:
    index: int
    kind: ChannelKind
    rpm: float | None
    rms_mm_s: float | None
    peak_mm_s: float | None
    crest: float | None
    zone: Zone | None
    fault: ChannelFault | None
    zone_shares: ZoneShares | None
    points: tuple[VelocityPoint, ...]
    spectrum: Spectrum | None
    envelope: EnvelopeSpectrum | None


@dataclass(frozen=True, slots=True, kw_only=True)
class VelocityAnalysis:
    name: str
    sample_rate_hz: float
    duration_s: float
    window_s: float
    band_hz: tuple[float, float]
    channels: tuple[VelocityChannel, ...]
