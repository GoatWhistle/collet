import asyncio

import numpy as np

from app.adapter.vibration.dat_reader import read_dat
from app.domain.errors import InvalidVibrationFile
from app.domain.vibration import (
    BAND_HZ,
    SENSITIVITY_V_PER_MS2,
    VelocityAnalysis,
    VelocityChannel,
    VelocityPoint,
    zone_of,
)

MIN_WINDOW_S = 0.1
MAX_POINTS = 600
MIN_SAMPLES = 1024


class NumpyVelocityAnalyzer:
    async def analyze(self, name: str, data: bytes) -> VelocityAnalysis:
        return await asyncio.to_thread(_analyze, name, data)


def _analyze(name: str, data: bytes) -> VelocityAnalysis:
    telemetry = read_dat(data)
    rate = telemetry.rate_hz
    length = min(len(c) for c in telemetry.channels)
    if length < MIN_SAMPLES:
        raise InvalidVibrationFile("Signal is too short to integrate")
    duration = length / rate
    window_s = max(MIN_WINDOW_S, duration / MAX_POINTS)
    window = int(round(window_s * rate))
    channels = tuple(
        _channel(index, _velocity(values[:length], rate), rate, window)
        for index, values in enumerate(telemetry.channels)
    )
    return VelocityAnalysis(
        name=name,
        sample_rate_hz=round(rate, 3),
        duration_s=round(duration, 4),
        window_s=round(window / rate, 4),
        band_hz=BAND_HZ,
        channels=channels,
    )


def _velocity(volts: np.ndarray, rate: float) -> np.ndarray:
    acceleration = (volts - volts.mean()) / SENSITIVITY_V_PER_MS2
    spectrum = np.fft.rfft(acceleration)
    frequency = np.fft.rfftfreq(len(acceleration), 1.0 / rate)
    low, high = BAND_HZ
    inside = (frequency >= low) & (frequency <= high)
    velocity = np.zeros_like(spectrum)
    velocity[inside] = spectrum[inside] / (2j * np.pi * frequency[inside])
    return np.fft.irfft(velocity, n=len(acceleration)) * 1000.0


def _channel(index: int, velocity: np.ndarray, rate: float, window: int) -> VelocityChannel:
    count = len(velocity) // window
    frames = velocity[: count * window].reshape(count, window)
    rms = np.sqrt(np.mean(frames**2, axis=1))
    peak = np.max(np.abs(frames), axis=1)
    total_rms = float(np.sqrt(np.mean(velocity**2)))
    total_peak = float(np.max(np.abs(velocity)))
    points = tuple(
        VelocityPoint(
            time_s=round((i + 0.5) * window / rate, 4),
            rms_mm_s=round(float(r), 4),
            peak_mm_s=round(float(p), 4),
            crest=round(float(p / r), 3) if r > 0 else 0.0,
        )
        for i, (r, p) in enumerate(zip(rms, peak, strict=True))
    )
    return VelocityChannel(
        index=index,
        rms_mm_s=round(total_rms, 4),
        peak_mm_s=round(total_peak, 4),
        crest=round(total_peak / total_rms, 3) if total_rms > 0 else 0.0,
        zone=zone_of(total_rms),
        points=points,
    )
