import type { PartGeometry } from "./part-solid"
import {
  type Bounds,
  circleRing,
  insideRegion,
  joinRegions,
  type Region,
  type Ring,
  ringArea,
  ringBounds,
  ringOf,
} from "./rings"

export const LEVEL_EPSILON = 1e-3

export interface Feature {
  readonly faces: readonly string[]
  readonly region: Region
  readonly low: number
  readonly high: number
  readonly radius: number | null
}

export interface Layer {
  readonly level: number
  readonly region: Region
}

export interface Void {
  readonly region: Region
  readonly high: number
}

export interface PartProfile {
  readonly geometry: PartGeometry
  readonly base: number
  readonly top: number
  readonly bounds: Bounds
  readonly layers: readonly Layer[]
  readonly voids: readonly Void[]
  readonly features: readonly Feature[]
  readonly silhouette: Region
}

type Cylinder = PartGeometry["cylinders"][number]

interface Sheet {
  readonly faceId: string
  readonly level: number
  readonly outer: Ring
  readonly holes: readonly Ring[]
}

function sheetOf(outline: PartGeometry["outlines"][number]): Sheet | null {
  const rings = outline.loops.map(ringOf).filter((ring) => ring.length >= 3)
  const outer = rings.reduce<Ring | null>(
    (best, ring) =>
      best === null || Math.abs(ringArea(ring)) > Math.abs(ringArea(best)) ? ring : best,
    null,
  )
  if (outer === null) return null
  return {
    faceId: outline.face_id,
    level: outline.level,
    outer,
    holes: rings.filter((ring) => ring !== outer),
  }
}

function sameBounds(a: Bounds, b: Bounds, tolerance: number): boolean {
  return a.every((value, index) => Math.abs(value - (b[index] ?? 0)) < tolerance)
}

function cylinderBounds(cylinder: Cylinder): Bounds {
  return [
    cylinder.box.low[0] ?? 0,
    cylinder.box.low[1] ?? 0,
    cylinder.box.high[0] ?? 0,
    cylinder.box.high[1] ?? 0,
  ]
}

function isBore(cylinder: Cylinder): boolean {
  const [x0, y0, x1, y1] = cylinderBounds(cylinder)
  const diameter = cylinder.radius * 2
  const slack = diameter * 0.05
  return (
    cylinder.axis === "z" &&
    Math.abs(x1 - x0 - diameter) < slack &&
    Math.abs(y1 - y0 - diameter) < slack
  )
}

function boreRing(cylinder: Cylinder, sheets: readonly Sheet[]): Ring {
  const bounds = cylinderBounds(cylinder)
  const tolerance = Math.max(cylinder.radius * 0.02, 1e-3)
  for (const sheet of sheets)
    for (const ring of [sheet.outer, ...sheet.holes])
      if (sameBounds(ringBounds(ring), bounds, tolerance)) return ring
  return circleRing(cylinder.axis_point[0] ?? 0, cylinder.axis_point[1] ?? 0, cylinder.radius)
}

function solidAt(
  layers: readonly Layer[],
  voids: readonly Void[],
  x: number,
  y: number,
  z: number,
) {
  if (voids.some((item) => item.high > z && insideRegion(item.region, x, y))) return false
  return layers.some((layer) => layer.level > z && insideRegion(layer.region, x, y))
}

function wallFaces(geometry: PartGeometry, sheet: Sheet): string[] {
  const [x0, y0, x1, y1] = ringBounds(sheet.outer)
  const within = (box: Cylinder["box"]) =>
    Math.abs((box.low[2] ?? 0) - sheet.level) < LEVEL_EPSILON &&
    (box.low[0] ?? 0) >= x0 - LEVEL_EPSILON &&
    (box.low[1] ?? 0) >= y0 - LEVEL_EPSILON &&
    (box.high[0] ?? 0) <= x1 + LEVEL_EPSILON &&
    (box.high[1] ?? 0) <= y1 + LEVEL_EPSILON
  return [
    ...geometry.planes
      .filter((plane) => plane.orientation !== "z" && within(plane.box))
      .map((plane) => plane.face_id),
    ...geometry.cylinders
      .filter((cylinder) => !isBore(cylinder) && within(cylinder.box))
      .map((cylinder) => cylinder.face_id),
  ]
}

function bores(
  geometry: PartGeometry,
  sheets: readonly Sheet[],
  layers: readonly Layer[],
  base: number,
  top: number,
) {
  const items = geometry.cylinders.filter(isBore).map((cylinder) => {
    const low = cylinder.box.low[2] ?? base
    const high = cylinder.box.high[2] ?? top
    const cx = cylinder.axis_point[0] ?? 0
    const cy = cylinder.axis_point[1] ?? 0
    const rim = cx + cylinder.radius * 0.92
    const closedAbove =
      high < top - LEVEL_EPSILON && solidAt(layers, [], rim, cy, high + LEVEL_EPSILON * 2)
    return { cylinder, low, high, rim, cy, closedAbove, ring: boreRing(cylinder, sheets) }
  })
  const voids: Void[] = items
    .filter((item) => item.closedAbove && item.low <= base + LEVEL_EPSILON)
    .map((item) => ({ region: [[item.ring]], high: item.high }))
  const features: Feature[] = items.map((item) => {
    const region: Region = [[item.ring]]
    if (item.closedAbove)
      return {
        faces: [item.cylinder.face_id],
        region,
        low: Number.NEGATIVE_INFINITY,
        high: item.high,
        radius: item.cylinder.radius,
      }
    const open =
      item.low <= base + LEVEL_EPSILON ||
      !solidAt(layers, voids, item.rim, item.cy, item.low - LEVEL_EPSILON * 2)
    return {
      faces: [item.cylinder.face_id],
      region,
      low: open ? Number.NEGATIVE_INFINITY : item.low,
      high: Number.POSITIVE_INFINITY,
      radius: item.cylinder.radius,
    }
  })
  return { voids, features }
}

export function buildProfile(geometry: PartGeometry): PartProfile {
  const base = geometry.box.low[2] ?? 0
  const top = geometry.box.high[2] ?? base + 1
  const bounds: Bounds = [
    geometry.box.low[0] ?? 0,
    geometry.box.low[1] ?? 0,
    geometry.box.high[0] ?? 1,
    geometry.box.high[1] ?? 1,
  ]
  const sheets = geometry.outlines.flatMap((outline) => sheetOf(outline) ?? [])
  const raised = sheets.filter((sheet) => sheet.level > base + LEVEL_EPSILON)
  const draft: Layer[] = raised.map((sheet) => ({
    level: sheet.level,
    region: [[sheet.outer, ...sheet.holes]],
  }))
  const { voids, features: holes } = bores(geometry, sheets, draft, base, top)
  const ceiling = (sheet: Sheet) =>
    voids.some(
      (item) =>
        Math.abs(item.high - sheet.level) < LEVEL_EPSILON &&
        sameBounds(ringBounds(item.region[0]?.[0] ?? []), ringBounds(sheet.outer), 1e-2),
    )
  const kept = raised.filter((sheet) => !ceiling(sheet))
  const layers: Layer[] =
    kept.length > 0
      ? kept.map((sheet) => ({ level: sheet.level, region: [[sheet.outer, ...sheet.holes]] }))
      : [
          {
            level: top,
            region: [
              [
                ringOf([
                  [bounds[0], bounds[1]],
                  [bounds[2], bounds[1]],
                  [bounds[2], bounds[3]],
                  [bounds[0], bounds[3]],
                ]),
              ],
            ],
          },
        ]
  const steps: Feature[] = kept
    .filter((sheet) => sheet.level < top - LEVEL_EPSILON)
    .map((sheet) => ({
      faces: [sheet.faceId, ...wallFaces(geometry, sheet)],
      region: [[sheet.outer]],
      low: sheet.level,
      high: Number.POSITIVE_INFINITY,
      radius: null,
    }))
  return {
    geometry,
    base,
    top,
    bounds,
    layers,
    voids,
    features: [...steps, ...holes],
    silhouette: joinRegions(layers.map((layer) => [[layer.region[0]?.[0] ?? []]])),
  }
}
