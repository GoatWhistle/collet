import { type Feature, type PartProfile, ringBounds } from "@/components/three/part"
import type { Footprint } from "./footprint"

export type Picked =
  | {
      readonly key: string
      readonly faces: readonly string[]
      readonly kind: "hole"
      readonly diameter: number
    }
  | {
      readonly key: string
      readonly faces: readonly string[]
      readonly kind: "area"
      readonly width: number
      readonly depth: number
    }
  | {
      readonly key: string
      readonly faces: readonly string[]
      readonly kind: "height"
      readonly height: number
    }

interface Point {
  readonly x: number
  readonly y: number
  readonly z: number
}

const NEAR = 0.6

function within(bounds: readonly number[], point: Point): boolean {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = bounds
  return (
    point.x >= x0 - NEAR && point.x <= x1 + NEAR && point.y >= y0 - NEAR && point.y <= y1 + NEAR
  )
}

function holeAt(
  feature: Feature,
  bounds: readonly number[],
  point: Point,
  flat: boolean,
  top: number,
): boolean {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = bounds
  const centre = Math.hypot(point.x - (x0 + x1) / 2, point.y - (y0 + y1) / 2)
  const solid = flat && point.z > top - NEAR
  return centre <= (feature.radius ?? 0) + NEAR && !solid
}

function areaAt(feature: Feature, point: Point, flat: boolean): boolean {
  if (flat) return Math.abs(point.z - feature.low) < NEAR
  return point.z >= feature.low - NEAR
}

function pickFeature(profile: PartProfile, point: Point, flat: boolean): Picked | null {
  for (const [index, feature] of profile.features.entries()) {
    const ring = feature.region[0]?.[0]
    const bounds = ring === undefined ? null : ringBounds(ring)
    if (bounds === null || !within(bounds, point)) continue
    const key = `feature-${index}`
    const faces = feature.faces
    if (feature.radius !== null) {
      if (holeAt(feature, bounds, point, flat, profile.top))
        return { key, faces, kind: "hole", diameter: feature.radius * 2 }
    } else if (areaAt(feature, point, flat))
      return {
        key,
        faces,
        kind: "area",
        width: bounds[2] - bounds[0],
        depth: bounds[3] - bounds[1],
      }
  }
  return null
}

export function pickAt(profile: PartProfile, foot: Footprint, point: Point, normal: Point): Picked {
  const flat = Math.abs(normal.z) > 0.9
  const found = pickFeature(profile, point, flat)
  if (found !== null) return found
  if (flat)
    return {
      key: "face",
      faces: [],
      kind: "area",
      width: foot.x1 - foot.x0,
      depth: foot.y1 - foot.y0,
    }
  return { key: "side", faces: [], kind: "height", height: foot.z1 - foot.z0 }
}
