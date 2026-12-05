import type { Bounds, Region, Ring } from "@/components/three/part/rings"
import type { Hole } from "./drawing-shape"

export const FONT = 14
export const GAP = 30
export const STEP = 24

export interface Margins {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
}

export interface View {
  readonly scale: number
  readonly x: (value: number) => number
  readonly y: (value: number) => number
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

export function distinct(values: readonly number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.filter((value, index) => index === 0 || value - (sorted[index - 1] ?? 0) > 0.05)
}

export function holeOffsets(holes: readonly Hole[], bounds: Bounds, flipped: boolean) {
  const [x0, y0, x1] = bounds
  const marked = holes.filter((hole) => hole.marked)
  return {
    across: distinct(marked.map((hole) => (flipped ? x1 - hole.cx : hole.cx - x0))),
    along: distinct(marked.map((hole) => hole.cy - y0)),
  }
}

export function marginsFor(across: number, along: number): Margins {
  return {
    top: across > 0 ? GAP + STEP * (across - 1) + FONT + 12 : 16,
    right: along > 0 ? GAP + STEP * (along - 1) + FONT + 12 : 16,
    bottom: GAP + FONT + 8,
    left: GAP + FONT + 10,
  }
}

export function fitView(
  bounds: Bounds,
  width: number,
  height: number,
  margins: Margins,
  flipped: boolean,
): View | null {
  const [x0, y0, x1, y1] = bounds
  const spanX = Math.max(x1 - x0, 1e-3)
  const spanY = Math.max(y1 - y0, 1e-3)
  const roomX = width - margins.left - margins.right
  const roomY = height - margins.top - margins.bottom
  if (roomX <= 8 || roomY <= 8) return null
  const scale = Math.min(roomX / spanX, roomY / spanY)
  const left = margins.left + (roomX - spanX * scale) / 2
  const top = margins.top + (roomY - spanY * scale) / 2
  return {
    scale,
    x: (value) => left + (flipped ? x1 - value : value - x0) * scale,
    y: (value) => top + (y1 - value) * scale,
    left,
    right: left + spanX * scale,
    top,
    bottom: top + spanY * scale,
  }
}

function ringPath(view: View, ring: Ring, closed: boolean): string {
  const points = ring.map(
    ([x, y], index) => `${index === 0 ? "M" : "L"}${view.x(x).toFixed(1)} ${view.y(y).toFixed(1)}`,
  )
  return `${points.join("")}${closed ? "Z" : ""}`
}

export function regionPath(view: View, region: Region): string {
  return region.flatMap((poly) => poly.map((ring) => ringPath(view, ring, true))).join("")
}

export function linePath(view: View, ring: Ring): string {
  return ringPath(view, ring, false)
}
