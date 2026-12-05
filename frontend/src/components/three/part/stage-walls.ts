import { onBoundary, type Region, type Ring, ringArea } from "./rings"
import type { StockBox } from "./stage-plan"

export const RAW = 0
export const MACHINED = 1
export const FRESH = 2
export const TOLERANCE = 2e-3
const SMOOTH = Math.cos((40 * Math.PI) / 180)

export interface Buffers {
  readonly position: number[]
  readonly normal: number[]
  readonly kind: number[]
  readonly shade: number[]
  readonly line: number[]
  readonly lineKind: number[]
}

function oriented(ring: Ring, positive: boolean): Ring {
  return ringArea(ring) > 0 === positive ? ring : [...ring].reverse()
}

function onFrame(box: StockBox, ax: number, ay: number, bx: number, by: number): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) < TOLERANCE
  return (
    (near(ax, box.x0) && near(bx, box.x0)) ||
    (near(ax, box.x1) && near(bx, box.x1)) ||
    (near(ay, box.y0) && near(by, box.y0)) ||
    (near(ay, box.y1) && near(by, box.y1))
  )
}

export interface WallContext {
  readonly out: Buffers
  readonly low: number
  readonly high: number
  readonly before: Region | null
  readonly blank: StockBox
  readonly stock: StockBox
  readonly shade: (z: number) => number
}

type Normal = readonly [number, number]

function blend(a: Normal, b: Normal): Normal | null {
  if (a[0] * b[0] + a[1] * b[1] < SMOOTH) return null
  const length = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1
  return [(a[0] + b[0]) / length, (a[1] + b[1]) / length]
}

function edgeNormals(ring: Ring): Normal[] {
  return ring.map((a, index) => {
    const b = ring[(index + 1) % ring.length] ?? a
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const length = Math.hypot(dx, dy) || 1
    return [dy / length, -dx / length]
  })
}

function wallKind(context: WallContext, a: Ring[number], b: Ring[number]): number {
  if (onFrame(context.blank, a[0], a[1], b[0], b[1])) return RAW
  const { before } = context
  if (before === null) return MACHINED
  return onBoundary(before, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, TOLERANCE) ? MACHINED : FRESH
}

export function wallRing(source: Ring, exterior: boolean, context: WallContext): void {
  const { out, low, high, stock, shade } = context
  const ring = oriented(source, exterior)
  const count = ring.length
  const normals = edgeNormals(ring)
  ring.forEach((a, index) => {
    const b = ring[(index + 1) % count] ?? a
    const own = normals[index] ?? [0, 0]
    const start = blend(normals[(index + count - 1) % count] ?? own, own)
    const end = blend(own, normals[(index + 1) % count] ?? own) ?? own
    const from = start ?? own
    const kind = wallKind(context, a, b)
    const cavity = !onFrame(stock, a[0], a[1], b[0], b[1])
    const dark = cavity ? shade(low) : 1
    const light = cavity ? shade(high) : 1
    out.position.push(
      ...[a[0], a[1], low, b[0], b[1], low, b[0], b[1], high],
      ...[a[0], a[1], low, b[0], b[1], high, a[0], a[1], high],
    )
    out.normal.push(
      ...[from[0], from[1], 0, end[0], end[1], 0, end[0], end[1], 0],
      ...[from[0], from[1], 0, end[0], end[1], 0, from[0], from[1], 0],
    )
    out.kind.push(kind, kind, kind, kind, kind, kind)
    out.shade.push(dark, dark, light, dark, light, light)
    if (start !== null) return
    out.line.push(a[0], a[1], low, a[0], a[1], high)
    out.lineKind.push(kind, kind)
  })
}
