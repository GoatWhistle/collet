export interface Waypoint {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly feed: boolean
}

export interface PathPoint {
  x: number
  y: number
  z: number
  cutting: boolean
}

const SAFE = 6
const POCKET = { cx: -8, cy: 0, w: 42, h: 30, depth: -6, step: 3.2 }
const SLOT = { y: 18, from: -34, to: 26, depth: -3 }
const HOLES: readonly (readonly [number, number])[] = [
  [26, -14],
  [26, 6],
  [34, -14],
  [34, 6],
]

function rapid(x: number, y: number): Waypoint[] {
  return [
    { x, y, z: SAFE, feed: false },
    { x, y, z: 0.5, feed: false },
  ]
}

function pocket(): Waypoint[] {
  const points: Waypoint[] = [...rapid(POCKET.cx, POCKET.cy)]
  for (let level = -2; level >= POCKET.depth; level -= 2) {
    points.push({ x: POCKET.cx, y: POCKET.cy, z: level, feed: true })
    for (let ring = POCKET.step; ring <= POCKET.w / 2; ring += POCKET.step) {
      const rx = ring
      const ry = Math.min(ring * (POCKET.h / POCKET.w), POCKET.h / 2)
      points.push(
        { x: POCKET.cx - rx, y: POCKET.cy - ry, z: level, feed: true },
        { x: POCKET.cx + rx, y: POCKET.cy - ry, z: level, feed: true },
        { x: POCKET.cx + rx, y: POCKET.cy + ry, z: level, feed: true },
        { x: POCKET.cx - rx, y: POCKET.cy + ry, z: level, feed: true },
        { x: POCKET.cx - rx, y: POCKET.cy - ry, z: level, feed: true },
      )
    }
    points.push({ x: POCKET.cx, y: POCKET.cy, z: level, feed: true })
  }
  return points
}

function slot(): Waypoint[] {
  return [
    ...rapid(SLOT.from, SLOT.y),
    { x: SLOT.from, y: SLOT.y, z: SLOT.depth, feed: true },
    { x: SLOT.to, y: SLOT.y, z: SLOT.depth, feed: true },
    { x: SLOT.to, y: SLOT.y, z: SAFE, feed: false },
  ]
}

function holes(): Waypoint[] {
  return HOLES.flatMap(([x, y]) => [
    ...rapid(x, y),
    { x, y, z: -14, feed: true },
    { x, y, z: SAFE, feed: false },
  ])
}

export function buildToolpath(): Waypoint[] {
  return [
    { x: 0, y: -40, z: SAFE * 3, feed: false },
    ...pocket(),
    ...slot(),
    ...holes(),
    { x: 0, y: -40, z: SAFE * 3, feed: false },
  ]
}

export interface Track {
  readonly points: readonly Waypoint[]
  readonly offsets: readonly number[]
  readonly duration: number
}

const FEED_SPEED = 38
const RAPID_SPEED = 160

export function buildTrack(points: readonly Waypoint[]): Track {
  const offsets = [0]
  let total = 0
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1]
    const b = points[index]
    if (a === undefined || b === undefined) continue
    const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    total += length / (b.feed ? FEED_SPEED : RAPID_SPEED)
    offsets.push(total)
  }
  return { points, offsets, duration: total }
}

export function sampleTrack(track: Track, time: number, out: PathPoint): PathPoint {
  const { points, offsets } = track
  let index = 1
  while (index < offsets.length - 1 && (offsets[index] ?? 0) < time) index += 1
  const a = points[index - 1] ?? points[0]
  const b = points[index] ?? a
  const start = offsets[index - 1] ?? 0
  const span = Math.max((offsets[index] ?? start) - start, 1e-6)
  const t = Math.min(Math.max((time - start) / span, 0), 1)
  if (a === undefined || b === undefined) return out
  out.x = a.x + (b.x - a.x) * t
  out.y = a.y + (b.y - a.y) * t
  out.z = a.z + (b.z - a.z) * t
  out.cutting = b.feed && out.z < 0
  return out
}
