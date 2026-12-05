import { type Feature, LEVEL_EPSILON, type PartProfile } from "@/components/three/part/part-profile"
import {
  type Bounds,
  meetRegions,
  type Region,
  type Ring,
  rectRegion,
  ringArea,
  ringBounds,
  ringOf,
} from "@/components/three/part/rings"
import { type StageState, sectionAt, stageLevels } from "@/components/three/part/stage-plan"

export interface DrawingMarks {
  readonly faces: ReadonlySet<string>
  readonly envelope: boolean
  readonly traced: boolean
}

export interface Hole {
  readonly cx: number
  readonly cy: number
  readonly r: number
  readonly marked: boolean
}

export interface Level {
  readonly region: Region
  readonly rank: number
}

export type Segment = readonly [number, number, number, number]

export interface MarkShapes {
  readonly regions: readonly Region[]
  readonly segments: readonly Segment[]
  readonly arcs: readonly Ring[]
  readonly contour: boolean
  readonly edges: boolean
}

export interface DrawingShape {
  readonly bounds: Bounds
  readonly outline: Region
  readonly levels: readonly Level[]
  readonly depth: number
  readonly holes: readonly Hole[]
  readonly marks: MarkShapes | null
}

type Geometry = PartProfile["geometry"]

function regionOfLoops(loops: Geometry["outlines"][number]["loops"]): Region {
  const rings = loops.map(ringOf).filter((ring) => ring.length >= 3)
  const outer = rings.reduce<Ring | null>(
    (best, ring) =>
      best === null || Math.abs(ringArea(ring)) > Math.abs(ringArea(best)) ? ring : best,
    null,
  )
  if (outer === null) return []
  return [[outer, ...rings.filter((ring) => ring !== outer)]]
}

function arcOf(cylinder: Geometry["cylinders"][number]): Ring {
  const [cx = 0, cy = 0] = cylinder.axis_point
  const [x0 = 0, y0 = 0] = cylinder.box.low
  const [x1 = 0, y1 = 0] = cylinder.box.high
  const slack = cylinder.radius * 0.02 + 1e-3
  const circle = Array.from({ length: 96 }, (_, index): [number, number] => {
    const angle = (index / 96) * Math.PI * 2
    return [cx + Math.cos(angle) * cylinder.radius, cy + Math.sin(angle) * cylinder.radius]
  })
  const inside = circle.map(
    ([x, y]) => x >= x0 - slack && x <= x1 + slack && y >= y0 - slack && y <= y1 + slack,
  )
  const start = inside.indexOf(false)
  if (start === -1) return [...circle, circle[0] ?? [cx, cy]]
  const points: Ring = []
  for (let step = 1; step <= circle.length; step += 1) {
    const index = (start + step) % circle.length
    const point = circle[index]
    if (inside[index] === true && point !== undefined) points.push(point)
  }
  return points
}

function regionOf(feature: Feature, state: StageState): Region {
  return state.removals.find((item) => item.feature === feature)?.region ?? feature.region
}

interface Ends {
  readonly top: Region
  readonly bottom: Region
}

function markShapes(
  profile: PartProfile,
  state: StageState,
  marks: DrawingMarks,
  ends: Ends,
): MarkShapes {
  const hit = (faces: readonly string[]) => faces.some((face) => marks.faces.has(face))
  const features = profile.features.filter((feature) => hit(feature.faces))
  const covered = new Set(features.flatMap((feature) => feature.faces))
  const { geometry } = profile
  const faceRegion = (outline: Geometry["outlines"][number]): Region => {
    if (Math.abs(outline.level - profile.top) < LEVEL_EPSILON) return ends.top
    if (Math.abs(outline.level - profile.base) < LEVEL_EPSILON) return ends.bottom
    return regionOfLoops(outline.loops)
  }
  const outlines = geometry.outlines
    .filter((outline) => marks.faces.has(outline.face_id) && !covered.has(outline.face_id))
    .map(faceRegion)
  const segments = geometry.planes
    .filter((plane) => plane.orientation !== "z" && marks.faces.has(plane.face_id))
    .map(
      (plane): Segment => [
        plane.box.low[0] ?? 0,
        plane.box.low[1] ?? 0,
        plane.box.high[0] ?? 0,
        plane.box.high[1] ?? 0,
      ],
    )
  const arcs = geometry.cylinders
    .filter(
      (cylinder) =>
        cylinder.axis === "z" &&
        marks.faces.has(cylinder.face_id) &&
        !covered.has(cylinder.face_id),
    )
    .map(arcOf)
  return {
    regions: [...features.map((feature) => regionOf(feature, state)), ...outlines],
    segments,
    arcs,
    contour: marks.envelope || marks.traced,
    edges: marks.traced,
  }
}

function holesOf(state: StageState, marks: DrawingMarks | null): Hole[] {
  const holes = new Map<string, Hole>()
  for (const item of state.removals) {
    const ring = item.region[0]?.[0]
    if (item.feature.radius === null || ring === undefined) continue
    const [x0, y0, x1, y1] = ringBounds(ring)
    const hole = {
      cx: (x0 + x1) / 2,
      cy: (y0 + y1) / 2,
      r: (x1 - x0) / 2,
      marked: marks !== null && item.feature.faces.some((face) => marks.faces.has(face)),
    }
    const key = `${hole.cx.toFixed(2)}:${hole.cy.toFixed(2)}`
    const known = holes.get(key)
    holes.set(
      key,
      known === undefined
        ? hole
        : { ...hole, r: Math.max(known.r, hole.r), marked: known.marked || hole.marked },
    )
  }
  return [...holes.values()]
}

export function drawingShape(
  profile: PartProfile,
  state: StageState,
  marks: DrawingMarks | null,
  flipped: boolean,
): DrawingShape {
  const zs = stageLevels(profile, state)
  const sections = zs
    .slice(1)
    .map((z, index) => sectionAt(profile, state, ((zs[index] ?? z) + z) / 2))
    .filter((region) => region.length > 0)
  const ordered = flipped ? [...sections].reverse() : sections
  const { stock } = state
  const frame = rectRegion(stock.x0, stock.y0, stock.x1, stock.y1)
  return {
    bounds: [stock.x0, stock.y0, stock.x1, stock.y1],
    outline: state.shaped ? meetRegions(frame, profile.silhouette) : frame,
    levels: ordered.map((region, index) => ({ region, rank: ordered.length - 1 - index })),
    depth: ordered.length,
    holes: holesOf(state, marks),
    marks:
      marks === null
        ? null
        : markShapes(profile, state, marks, {
            top: sections.at(-1) ?? frame,
            bottom: sections[0] ?? frame,
          }),
  }
}
