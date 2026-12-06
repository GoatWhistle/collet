"use client"

import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import type { Envelope, Spectrum } from "./analysis"
import { niceCeil } from "./chart-path"
import { type GradientStop, SpectrumChart } from "./spectrum-chart"
import { ZONES } from "./zones"

const ALARM_RATIO = 6
const LEAST_VELOCITY_TOP = 0.5
const GOOD = "var(--success)"
const FAIR = "var(--warning)"
const BAD = "var(--danger)"

function limit(index: number): number {
  return ZONES[index]?.to ?? 0
}

function peakOf(frequency: readonly number[], amplitude: readonly number[]) {
  return amplitude.reduce(
    (best, value, index) =>
      value > best.value ? { value, frequency: frequency[index] ?? 0 } : best,
    { value: 0, frequency: 0 },
  )
}

function digits(value: number): number {
  return value >= 10 ? 1 : value >= 1 ? 2 : 3
}

function Caption({
  text,
  low,
  high,
}: {
  readonly text: string
  readonly low: MessageKey
  readonly high: MessageKey
}) {
  const { t } = useT()
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
      <p className="tabular-nums">{text}</p>
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {t(low)}
        <span
          className="h-1.5 w-16 rounded-full"
          style={{ backgroundImage: `linear-gradient(to right, ${GOOD}, ${FAIR}, ${BAD})` }}
          aria-hidden="true"
        />
        {t(high)}
      </span>
    </div>
  )
}

export function VelocitySpectrum({
  spectrum,
  band,
}: {
  readonly spectrum: Spectrum
  readonly band: readonly number[]
}) {
  const { t, locale } = useT()
  const peak = peakOf(spectrum.frequency_hz, spectrum.amplitude)
  const top = niceCeil(Math.max(peak.value * 1.1, LEAST_VELOCITY_TOP))
  const value = (amount: number) =>
    t("vibration.value", { value: formatNumber(locale, amount, digits(amount)) })
  const stops: GradientStop[] = [
    { value: 0, color: GOOD },
    { value: limit(0), color: GOOD },
    { value: limit(1), color: FAIR },
    { value: limit(2), color: BAD },
  ]
  return (
    <div className="grid gap-4">
      <Caption
        text={t("vibration.spectrum.peak", {
          value: value(peak.value),
          frequency: formatNumber(locale, peak.frequency, 1),
        })}
        low="vibration.spectrum.good"
        high="vibration.spectrum.bad"
      />
      <SpectrumChart
        frequency={spectrum.frequency_hz}
        amplitude={spectrum.amplitude}
        range={[band[0] ?? 10, band[1] ?? 1000]}
        top={top}
        stops={stops}
        marks={[1, 2].map((index) => ({
          value: limit(index),
          label: formatNumber(locale, limit(index), 1),
        }))}
        format={value}
        label={t("vibration.spectrum.chart")}
      />
    </div>
  )
}

export function EnvelopeSpectrum({ envelope }: { readonly envelope: Envelope }) {
  const { t, locale } = useT()
  const peak = peakOf(envelope.frequency_hz, envelope.amplitude)
  const floor = envelope.floor
  const top = niceCeil(Math.max(peak.value * 1.1, floor * ALARM_RATIO * 0.5, 1e-6))
  const value = (amount: number) =>
    t("vibration.envelope.value", { value: formatNumber(locale, amount, digits(amount)) })
  const stops: GradientStop[] = [
    { value: floor, color: GOOD },
    { value: (floor * (ALARM_RATIO + 1)) / 2, color: FAIR },
    { value: floor * ALARM_RATIO, color: BAD },
  ]
  const [low = 0, high = 0] = envelope.band_hz
  return (
    <div className="grid gap-4">
      <Caption
        text={t("vibration.envelope.peak", {
          value: value(peak.value),
          frequency: formatNumber(locale, peak.frequency, 1),
          ratio: formatNumber(locale, floor > 0 ? peak.value / floor : 0, 1),
        })}
        low="vibration.envelope.good"
        high="vibration.envelope.bad"
      />
      <SpectrumChart
        frequency={envelope.frequency_hz}
        amplitude={envelope.amplitude}
        range={[0, envelope.frequency_hz[envelope.frequency_hz.length - 1] ?? 500]}
        top={top}
        stops={stops}
        marks={[{ value: floor, label: t("vibration.envelope.floor") }]}
        format={value}
        label={t("vibration.envelope.chart", {
          low: formatNumber(locale, low, 0),
          high: formatNumber(locale, high, 0),
        })}
      />
    </div>
  )
}
