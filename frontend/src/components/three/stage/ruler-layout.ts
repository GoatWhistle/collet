export interface RulerMark {
  readonly x: number
  readonly y: number
}

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000]

export function stepOf(span: number): number {
  return STEPS.find((step) => span / step <= 6) ?? 1000
}

export function ticksOf(length: number, step: number): number[] {
  const list: number[] = []
  for (let value = 0; value <= length + 1e-6; value += step / 2) list.push(value)
  return list
}

export function innerValues(values: readonly number[], length: number): number[] {
  const rounded = values.map((value) => Math.round(value * 10) / 10)
  return [...new Set(rounded)]
    .filter((value) => value > 0.5 && value < length - 0.5)
    .sort((a, b) => a - b)
}

export function labelsOf(
  length: number,
  step: number,
  marks: readonly number[],
  zero: boolean,
  gap: number,
): number[] {
  const room = Math.max(step * 0.4, gap)
  const candidates = ticksOf(length, step)
    .filter((value) => Math.abs(value / step - Math.round(value / step)) < 1e-6)
    .filter((value) => zero || value > 0)
    .filter((value) => marks.every((mark) => Math.abs(mark - value) > room))
  const kept: number[] = []
  for (const value of candidates.reverse())
    if (kept.every((other) => Math.abs(other - value) >= gap * 1.2)) kept.push(value)
  return kept.reverse()
}

export function spacedValues(values: readonly number[], gap: number): number[] {
  const kept: number[] = []
  for (const value of values)
    if (kept.every((other) => Math.abs(other - value) >= gap)) kept.push(value)
  return kept
}

export function axisLine(length: number, scale: number): number[] {
  const half = (length * scale) / 2
  return [-half, 0, 0, half, 0, 0]
}

export function tickLines(length: number, step: number, scale: number, major: number): number[] {
  const half = (length * scale) / 2
  const points = [-half, 0, 0, half, 0, 0]
  for (const value of ticksOf(length, step)) {
    const x = value * scale - half
    const size = Math.abs(value / step - Math.round(value / step)) < 1e-6 ? major : major / 2
    points.push(x, 0, 0, x, 0, size)
  }
  return points
}

export function markLines(
  marks: readonly number[],
  length: number,
  scale: number,
  size: number,
): number[] {
  const half = (length * scale) / 2
  return marks.flatMap((value) => [value * scale - half, 0, 0, value * scale - half, 0, size])
}
