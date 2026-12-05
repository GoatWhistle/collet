import { difference, intersection, union } from "polyclip-ts"

export type Ring = [number, number][]
export type Region = Ring[][]

export type Bounds = readonly [number, number, number, number]

const GRID = 1e4

function snap(value: number): number {
  return Math.round(value * GRID) / GRID
}

export function ringOf(points: readonly (readonly number[])[]): Ring {
  const ring: Ring = points.map((point) => [snap(point[0] ?? 0), snap(point[1] ?? 0)])
  const first = ring[0]
  const last = ring.at(-1)
  if (first !== undefined && last !== undefined && ring.length > 1)
    if (first[0] === last[0] && first[1] === last[1]) ring.pop()
  return ring
}

export function ringArea(ring: Ring): number {
  let area = 0
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i] ?? [0, 0]
    const b = ring[(i + 1) % ring.length] ?? a
    area += a[0] * b[1] - b[0] * a[1]
  }
  return area / 2
}

export function ringBounds(ring: Ring): Bounds {
  let x0 = Number.POSITIVE_INFINITY
  let y0 = Number.POSITIVE_INFINITY
  let x1 = Number.NEGATIVE_INFINITY
  let y1 = Number.NEGATIVE_INFINITY
  for (const [x, y] of ring) {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  return [x0, y0, x1, y1]
}

export function rectRegion(x0: number, y0: number, x1: number, y1: number): Region {
  return [
    [
      ringOf([
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]),
    ],
  ]
}

export function circleRing(cx: number, cy: number, radius: number, segments = 48): Ring {
  return ringOf(
    Array.from({ length: segments }, (_, index) => {
      const angle = (index / segments) * Math.PI * 2
      return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]
    }),
  )
}

export function scaleRing(ring: Ring, factor: number): Ring {
  const [x0, y0, x1, y1] = ringBounds(ring)
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  return ringOf(ring.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]))
}

function opened(ring: Ring): Ring {
  const first = ring[0]
  const last = ring.at(-1)
  const closed =
    ring.length > 1 && first !== undefined && first[0] === last?.[0] && first[1] === last?.[1]
  return closed ? ring.slice(0, -1) : ring
}

function attempt(run: () => Region, fallback: Region): Region {
  try {
    return run().map((poly) => poly.map(opened))
  } catch {
    return fallback
  }
}

export function joinRegions(regions: readonly Region[]): Region {
  const filled = regions.filter((region) => region.length > 0)
  const [first, ...rest] = filled
  if (first === undefined) return []
  if (rest.length === 0) return first
  return attempt(() => union(first, ...rest), first)
}

export function cutRegion(subject: Region, clips: readonly Region[]): Region {
  const filled = clips.filter((region) => region.length > 0)
  if (subject.length === 0 || filled.length === 0) return subject
  return attempt(() => difference(subject, ...filled), subject)
}

export function meetRegions(a: Region, b: Region): Region {
  if (a.length === 0 || b.length === 0) return []
  return attempt(() => intersection(a, b), [])
}

export function insideRing(ring: Ring, x: number, y: number): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i] ?? [0, 0]
    const b = ring[j] ?? a
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside
  }
  return inside
}

export function insideRegion(region: Region, x: number, y: number): boolean {
  return region.some((poly) => {
    const [outer, ...holes] = poly
    if (outer === undefined || !insideRing(outer, x, y)) return false
    return !holes.some((hole) => insideRing(hole, x, y))
  })
}

function segmentGap(a: readonly number[], b: readonly number[], x: number, y: number): number {
  const ax = a[0] ?? 0
  const ay = a[1] ?? 0
  const dx = (b[0] ?? 0) - ax
  const dy = (b[1] ?? 0) - ay
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : ((x - ax) * dx + (y - ay) * dy) / length
  const u = Math.min(Math.max(t, 0), 1)
  return Math.hypot(ax + dx * u - x, ay + dy * u - y)
}

function onRing(ring: Ring, x: number, y: number, tolerance: number): boolean {
  return ring.some(
    (a, index) => segmentGap(a, ring[(index + 1) % ring.length] ?? a, x, y) < tolerance,
  )
}

export function onBoundary(region: Region, x: number, y: number, tolerance: number): boolean {
  return region.some((poly) => poly.some((ring) => onRing(ring, x, y, tolerance)))
}
