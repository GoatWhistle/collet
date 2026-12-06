import type { Schemas } from "@/lib/api"
import { ZONES } from "./zones"

export type Analysis = Omit<Schemas["VibrationAnalysisResponse"], "band_hz"> & {
  readonly band_hz: readonly number[]
}
export type Channel = Schemas["VibrationChannelSchema"]
export type Spectrum = Schemas["VibrationSpectrumSchema"]
export type Envelope = Schemas["VibrationEnvelopeSchema"]

export interface Outliers {
  readonly c: number
  readonly d: number
}

export interface Summary {
  readonly zone: string | null
  readonly rms: number | null
  readonly outliers: Outliers | null
  readonly rpm: number | null
}

export function isRevMark(channel: Channel): boolean {
  return channel.kind === "rev_mark"
}

export function isFaulty(channel: Channel): boolean {
  return channel.fault !== null && channel.fault !== undefined
}

export function isSound(channel: Channel): boolean {
  return !isRevMark(channel) && !isFaulty(channel)
}

export function zoneRank(zone: string | null | undefined): number {
  return ZONES.findIndex((meta) => meta.name === zone)
}

export function outliersOf(channel: Channel): Outliers | null {
  const shares = channel.zone_shares
  if (shares === null || shares === undefined) return null
  return { c: shares.C, d: shares.D }
}

function severity(channel: Channel): number {
  if (!isSound(channel)) return -1
  const outliers = outliersOf(channel)
  return zoneRank(channel.zone) * 10 + (outliers === null ? 0 : outliers.d * 5 + outliers.c)
}

export function worstChannel(channels: readonly Channel[]): Channel | undefined {
  return channels.reduce<Channel | undefined>(
    (best, channel) =>
      best === undefined ||
      severity(channel) > severity(best) ||
      (severity(channel) === severity(best) && (channel.rms_mm_s ?? 0) > (best.rms_mm_s ?? 0))
        ? channel
        : best,
    undefined,
  )
}

export function summaryOf(analysis: Analysis): Summary {
  const worst = worstChannel(analysis.channels.filter(isSound))
  const mark = analysis.channels.find(isRevMark)
  return {
    zone: worst?.zone ?? null,
    rms: worst?.rms_mm_s ?? null,
    outliers: worst === undefined ? null : outliersOf(worst),
    rpm: mark?.rpm ?? null,
  }
}
