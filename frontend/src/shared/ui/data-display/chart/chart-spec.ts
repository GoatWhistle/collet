export type ChartType = "line" | "bar"

export type ChartRow = Readonly<Record<string, string | number>>

export interface ChartSpec {
  readonly type: ChartType
  readonly title: string
  readonly x: string
  readonly y: readonly string[]
  readonly unit: string
  readonly data: readonly ChartRow[]
}

export const MAX_SERIES = 5
const MAX_ROWS = 500

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function row(value: unknown, keys: readonly string[]): ChartRow | null {
  if (!isRecord(value)) return null
  const result: Record<string, string | number> = {}
  for (const key of keys) {
    const cell = value[key]
    if (typeof cell === "number" && Number.isFinite(cell)) result[key] = cell
    else if (typeof cell === "string") result[key] = cell
    else return null
  }
  return result
}

function seriesOf(value: unknown): string[] | null {
  const list = typeof value === "string" ? [value] : value
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_SERIES) return null
  return list.every((item) => typeof item === "string") ? list : null
}

export function parseChartSpec(source: string): ChartSpec | null {
  let raw: unknown
  try {
    raw = JSON.parse(source)
  } catch {
    return null
  }
  if (!isRecord(raw) || typeof raw.x !== "string" || !Array.isArray(raw.data)) return null
  const y = seriesOf(raw.y)
  if (y === null || raw.data.length === 0 || raw.data.length > MAX_ROWS) return null
  const keys = [raw.x, ...y]
  const data = raw.data.map((item) => row(item, keys))
  if (data.some((item) => item === null)) return null
  const rows = data as ChartRow[]
  if (!y.every((key) => rows.every((item) => typeof item[key] === "number"))) return null
  return {
    type: raw.type === "bar" ? "bar" : "line",
    title: typeof raw.title === "string" ? raw.title : "",
    x: raw.x,
    y,
    unit: typeof raw.unit === "string" ? raw.unit : "",
    data: rows,
  }
}

export function seriesValues(spec: ChartSpec, key: string): number[] {
  return spec.data.map((item) => {
    const value = item[key]
    return typeof value === "number" ? value : 0
  })
}
