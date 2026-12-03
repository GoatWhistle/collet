export interface Scale {
  readonly min: number
  readonly max: number
  readonly ticks: readonly number[]
}

const STEPS = [1, 2, 2.5, 5, 10]

function niceStep(span: number, count: number): number {
  const raw = span / Math.max(1, count)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = STEPS.find((candidate) => candidate * magnitude >= raw) ?? 10
  return step * magnitude
}

export function linearScale(values: readonly number[], count = 4, zero = false): Scale {
  const finite = values.filter(Number.isFinite)
  let low = Math.min(...finite, zero ? 0 : Number.POSITIVE_INFINITY)
  let high = Math.max(...finite, zero ? 0 : Number.NEGATIVE_INFINITY)
  if (!Number.isFinite(low) || !Number.isFinite(high)) {
    low = 0
    high = 1
  }
  if (low === high) {
    low -= Math.abs(low) * 0.5 || 1
    high += Math.abs(high) * 0.5 || 1
  }
  const step = niceStep(high - low, count)
  const min = Math.floor(low / step) * step
  const max = Math.ceil(high / step) * step
  const ticks: number[] = []
  for (let tick = min; tick <= max + step / 2; tick += step)
    ticks.push(Number(tick.toPrecision(12)))
  return { min, max, ticks }
}

export function project(value: number, scale: Scale, from: number, to: number): number {
  const span = scale.max - scale.min || 1
  return from + ((value - scale.min) / span) * (to - from)
}

export function labelStride(count: number, room: number): number {
  return Math.max(1, Math.ceil(count / Math.max(1, room)))
}
