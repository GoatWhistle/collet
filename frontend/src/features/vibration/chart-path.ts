export const CHART_WIDTH = 600
export const CHART_HEIGHT = 200

const MAX_POINTS = 140
const NICE_STEPS = [1, 2, 2.5, 5, 10] as const
const MIN_TOP = 8
const FLAG_MAJORITY = 0.5

interface Point {
  readonly x: number
  readonly y: number
}

export function niceCeil(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value))
  const step = NICE_STEPS.find((candidate) => candidate * power >= value) ?? 10
  return step * power
}

export function topOf(values: readonly number[], least = MIN_TOP): number {
  const peak = values.reduce((max, value) => Math.max(max, value), 0)
  return niceCeil(Math.max(peak * 1.05, least))
}

function buckets<T, R>(items: readonly T[], reduce: (slice: readonly T[]) => R): R[] {
  if (items.length <= MAX_POINTS) return items.map((item) => reduce([item]))
  const size = items.length / MAX_POINTS
  return Array.from({ length: MAX_POINTS }, (_, index) =>
    reduce(items.slice(Math.floor(index * size), Math.floor((index + 1) * size))),
  )
}

function mean(slice: readonly number[]): number {
  return slice.reduce((sum, value) => sum + value, 0) / Math.max(slice.length, 1)
}

function majority(slice: readonly boolean[]): boolean {
  return slice.filter(Boolean).length / Math.max(slice.length, 1) >= FLAG_MAJORITY
}

function pointsOf(values: readonly number[], top: number): Point[] {
  const series = buckets(values, mean)
  return series.map((value, index) => ({
    x: (index / Math.max(series.length - 1, 1)) * CHART_WIDTH,
    y: CHART_HEIGHT - (Math.min(value, top) / top) * CHART_HEIGHT,
  }))
}

function at(point: Point): string {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`
}

function segment(points: readonly Point[], index: number): string {
  const start = points[index - 1]
  const end = points[index]
  if (start === undefined || end === undefined) return ""
  const before = points[index - 2] ?? start
  const after = points[index + 1] ?? end
  const first = { x: start.x + (end.x - before.x) / 6, y: start.y + (end.y - before.y) / 6 }
  const second = { x: end.x - (after.x - start.x) / 6, y: end.y - (after.y - start.y) / 6 }
  return `C${at(first)} ${at(second)} ${at(end)}`
}

function trace(points: readonly Point[], from: number, to: number): string {
  const start = points[from]
  if (start === undefined) return ""
  const parts = [`M${at(start)}`]
  for (let index = from + 1; index <= to; index += 1) parts.push(segment(points, index))
  return parts.join(" ")
}

export function linePath(values: readonly number[], top: number): string {
  const points = pointsOf(values, top)
  return trace(points, 0, points.length - 1)
}

export function areaPath(values: readonly number[], top: number): string {
  const line = linePath(values, top)
  return line === "" ? "" : `${line} L${CHART_WIDTH} ${CHART_HEIGHT} L0 ${CHART_HEIGHT} Z`
}

export function flaggedPath(
  values: readonly number[],
  flags: readonly boolean[],
  top: number,
): string {
  const points = pointsOf(values, top)
  const marked = buckets(flags, majority)
  const runs: string[] = []
  let start = -1
  marked.forEach((flag, index) => {
    if (flag && start < 0) start = index
    const closes = start >= 0 && (!flag || index === marked.length - 1)
    if (!closes) return
    const end = flag ? index : index - 1
    runs.push(trace(points, Math.max(start - 1, 0), Math.min(end + 1, points.length - 1)))
    start = -1
  })
  return runs.join(" ")
}
