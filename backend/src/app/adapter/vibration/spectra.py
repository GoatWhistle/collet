from itertools import pairwise

import numpy as np

from app.domain.vibration import (
    BAND_HZ,
    ENVELOPE_BAND_HZ,
    ENVELOPE_MAX_HZ,
    EnvelopeSpectrum,
    Spectrum,
)

MAX_BINS = 400
TARGET_RESOLUTION_HZ = 1.0
MIN_SEGMENT = 1024
BATCH = 16
NYQUIST_SHARE = 0.45


def _segment(length: int, rate: float) -> int:
    wanted = 1 << int(np.ceil(np.log2(max(rate / TARGET_RESOLUTION_HZ, MIN_SEGMENT))))
    fitting = 1 << int(np.floor(np.log2(length)))
    return max(min(wanted, fitting), 2)


def _welch(signal: np.ndarray, rate: float) -> tuple[np.ndarray, np.ndarray]:
    size = _segment(len(signal), rate)
    step = size // 2
    window = np.hanning(size)
    scale = np.sqrt(2.0) / window.sum()
    starts = range(0, len(signal) - size + 1, step)
    power = np.zeros(size // 2 + 1)
    count = 0
    offsets = list(starts)
    for first in range(0, len(offsets), BATCH):
        chunk = np.stack([signal[o : o + size] for o in offsets[first : first + BATCH]])
        chunk = chunk - chunk.mean(axis=1, keepdims=True)
        lines = np.abs(np.fft.rfft(chunk * window, axis=1)) * scale
        power += np.sum(lines**2, axis=0)
        count += len(chunk)
    frequency = np.fft.rfftfreq(size, 1.0 / rate)
    return frequency, np.sqrt(power / max(count, 1))


def _peaks(
    frequency: np.ndarray, amplitude: np.ndarray, low: float, high: float
) -> tuple[tuple[float, ...], tuple[float, ...]]:
    inside = (frequency >= low) & (frequency <= high)
    f, a = frequency[inside], amplitude[inside]
    if len(f) <= MAX_BINS:
        return tuple(round(float(x), 2) for x in f), tuple(round(float(x), 5) for x in a)
    edges = np.linspace(0, len(f), MAX_BINS + 1).astype(int)
    picked = [
        start + int(np.argmax(a[start:end]))
        for start, end in pairwise(edges.tolist())
        if end > start
    ]
    return (
        tuple(round(float(f[i]), 2) for i in picked),
        tuple(round(float(a[i]), 5) for i in picked),
    )


def velocity_spectrum(velocity: np.ndarray, rate: float) -> Spectrum:
    frequency, amplitude = _welch(velocity, rate)
    f, a = _peaks(frequency, amplitude, *BAND_HZ)
    return Spectrum(frequency_hz=f, amplitude=a, resolution_hz=round(float(frequency[1]), 4))


def envelope_spectrum(acceleration: np.ndarray, rate: float) -> EnvelopeSpectrum | None:
    low = ENVELOPE_BAND_HZ[0]
    high = min(ENVELOPE_BAND_HZ[1], NYQUIST_SHARE * rate)
    if high <= low * 2:
        return None
    length = len(acceleration)
    spectrum = np.fft.fft(acceleration - acceleration.mean())
    frequency = np.fft.fftfreq(length, 1.0 / rate)
    analytic = np.zeros_like(spectrum)
    inside = (frequency >= low) & (frequency <= high)
    analytic[inside] = 2.0 * spectrum[inside]
    envelope = np.abs(np.fft.ifft(analytic))
    lines, amplitude = _welch(envelope, rate)
    band = (lines >= 1.0) & (lines <= ENVELOPE_MAX_HZ)
    floor = float(np.median(amplitude[band])) if band.any() else 0.0
    f, a = _peaks(lines, amplitude, 1.0, ENVELOPE_MAX_HZ)
    return EnvelopeSpectrum(
        band_hz=(low, round(high, 1)),
        frequency_hz=f,
        amplitude=a,
        resolution_hz=round(float(lines[1]), 4),
        floor=round(floor, 5),
    )
