import type { Schemas } from "@/lib/api"
import { ZONES } from "./zones"

export type Analysis = Omit<Schemas["VibrationAnalysisResponse"], "band_hz"> & {
  readonly band_hz: readonly number[]
}
export type Channel = Schemas["VibrationChannelSchema"]
export type Norm = Schemas["VibrationNormSchema"]

const WARN_FACTOR = 3
const RATE_TOLERANCE = 1e-6

export type RowKind = "reference" | "peer" | "self"

export type Deviation =
  | { readonly kind: "reference" }
  | { readonly kind: "pending" }
  | { readonly kind: "none" }
  | { readonly kind: "share"; readonly share: number; readonly raised: boolean }

export interface Summary {
  readonly zone: string | null
  readonly rms: number | null
}

export function isFaulty(channel: Channel): boolean {
  return channel.fault !== null && channel.fault !== undefined
}

function sound(channels: readonly Channel[]): Channel[] {
  return channels.filter((channel) => !isFaulty(channel))
}

export function isRaised(norm: Norm): boolean {
  return norm.alarm_share > norm.expected_alarm_share * WARN_FACTOR
}

export function compatible(left: Analysis, right: Analysis): boolean {
  const rate = Math.max(left.sample_rate_hz, right.sample_rate_hz, 1)
  return (
    Math.abs(left.sample_rate_hz - right.sample_rate_hz) <= rate * RATE_TOLERANCE &&
    left.channels.length === right.channels.length
  )
}

function sensorKey(analysis: Analysis): string {
  return `${Math.round(analysis.sample_rate_hz)}:${analysis.channels.length}`
}

export function defaultReference(
  names: readonly string[],
  analyses: ReadonlyMap<string, Analysis>,
): string | null {
  const groups = new Map<string, string[]>()
  for (const name of names) {
    const analysis = analyses.get(name)
    if (analysis === undefined) continue
    const key = sensorKey(analysis)
    groups.set(key, [...(groups.get(key) ?? []), name])
  }
  let best: string[] = []
  for (const group of groups.values()) if (group.length > best.length) best = group
  return best[0] ?? null
}

export function zoneRank(zone: string | null | undefined): number {
  return ZONES.findIndex((meta) => meta.name === zone)
}

export function summaryOf(analysis: Analysis): Summary {
  const worst = sound(analysis.channels).reduce<Channel | undefined>(
    (current, channel) =>
      current === undefined ||
      zoneRank(channel.zone) > zoneRank(current.zone) ||
      (channel.zone === current.zone && channel.rms_mm_s > current.rms_mm_s)
        ? channel
        : current,
    undefined,
  )
  return { zone: worst?.zone ?? null, rms: worst?.rms_mm_s ?? null }
}

export function deviationOf(analysis: Analysis): Deviation {
  const norms = sound(analysis.channels).flatMap((channel) =>
    channel.norm === null || channel.norm === undefined ? [] : [channel.norm],
  )
  if (norms.length === 0) return { kind: "none" }
  return {
    kind: "share",
    share: Math.max(...norms.map((norm) => norm.alarm_share)),
    raised: norms.some(isRaised),
  }
}
