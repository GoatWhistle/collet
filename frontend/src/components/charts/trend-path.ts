export const TREND_WIDTH = 600
export const TREND_HEIGHT = 160

const MAX_POINTS = 120
const NICE_STEPS = [1, 2, 2.5, 5, 10] as const

export interface Range {
  readonly low: number
  readonly high: number
}

interface Point {
  readonly x: number
  readonly y: number
}

function niceStep(span: number): number {
  const raw = span / 4 || 1
  const power = 10 ** Math.floor(Math.log10(raw))
  return (NICE_STEPS.find((candidate) => candidate * power >= raw) ?? 10) * power
}

export function rangeOf(values: readonly number[], fromZero: boolean, floor = 0): Range {
  const high = Math.max(...values, floor)
  const low = fromZero ? 0 : Math.min(...values)
  const pad = (high - low || Math.abs(high) || 1) * 0.1
  const step = niceStep(high - low + 2 * pad)
  return {
    low: fromZero ? 0 : Math.floor((low - pad) / step) * step,
    high: Math.ceil((high + pad) / step) * step,
  }
}

export function yOf(value: number, range: Range): number {
  const span = range.high - range.low || 1
  const share = (Math.min(Math.max(value, range.low), range.high) - range.low) / span
  return TREND_HEIGHT - share * TREND_HEIGHT
}

function sampled(values: readonly number[]): number[] {
  if (values.length <= MAX_POINTS) return [...values]
  const size = values.length / MAX_POINTS
  return Array.from({ length: MAX_POINTS }, (_, index) => {
    const slice = values.slice(Math.floor(index * size), Math.floor((index + 1) * size))
    return slice.reduce((sum, value) => sum + value, 0) / Math.max(slice.length, 1)
  })
}

function pointsOf(values: readonly number[], range: Range): Point[] {
  const series = sampled(values)
  return series.map((value, index) => ({
    x: (index / Math.max(series.length - 1, 1)) * TREND_WIDTH,
    y: yOf(value, range),
  }))
}

function at(point: Point): string {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`
}

function curve(points: readonly Point[]): string {
  const first = points[0]
  if (first === undefined) return ""
  const parts = [`M${at(first)}`]
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1] ?? first
    const end = points[index] ?? start
    const before = points[index - 2] ?? start
    const after = points[index + 1] ?? end
    const one = { x: start.x + (end.x - before.x) / 6, y: start.y + (end.y - before.y) / 6 }
    const two = { x: end.x - (after.x - start.x) / 6, y: end.y - (after.y - start.y) / 6 }
    parts.push(`C${at(one)} ${at(two)} ${at(end)}`)
  }
  return parts.join(" ")
}

export function trendLine(values: readonly number[], range: Range): string {
  return curve(pointsOf(values, range))
}

export function trendArea(values: readonly number[], range: Range): string {
  const line = trendLine(values, range)
  return line === "" ? "" : `${line} L${TREND_WIDTH} ${TREND_HEIGHT} L0 ${TREND_HEIGHT} Z`
}

export function lastPoint(values: readonly number[], range: Range): Point | null {
  const points = pointsOf(values, range)
  return points[points.length - 1] ?? null
}
