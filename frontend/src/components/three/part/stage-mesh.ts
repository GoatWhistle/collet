import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three"
import type { PartProfile } from "./part-profile"
import { cutRegion, meetRegions, onBoundary, type Region } from "./rings"
import { type StageState, type StockBox, sectionAt, stageLevels } from "./stage-plan"
import {
  type Buffers,
  FRESH,
  MACHINED,
  RAW,
  TOLERANCE,
  type WallContext,
  wallRing,
} from "./stage-walls"

export interface StageMesh {
  readonly solid: BufferGeometry
  readonly edges: BufferGeometry
}

const DELTA = 5e-3

type Sampler = (z: number) => Region

function sampler(profile: PartProfile, state: StageState): Sampler {
  return (z) => sectionAt(profile, state, z)
}

const differences = new WeakMap<Region, WeakMap<Region, Region>>()
const NONE: Region = []

function exposed(solid: Region, cover: Region): Region {
  if (solid === cover || solid.length === 0) return NONE
  if (cover.length === 0) return solid
  const row = differences.get(solid) ?? new WeakMap<Region, Region>()
  differences.set(solid, row)
  const hit = row.get(cover)
  if (hit !== undefined) return hit
  const region = cutRegion(solid, [cover])
  row.set(cover, region)
  return region
}

interface CapStyle {
  readonly level: number
  readonly up: boolean
  readonly kind: number
  readonly shade: number
}

function triangle(
  points: readonly Vector2[],
  face: readonly number[],
  style: CapStyle,
  out: Buffers,
) {
  const [a, b, c] = face.map((index) => points[index])
  if (a === undefined || b === undefined || c === undefined) return
  const ccw = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y) > 0
  for (const point of ccw === style.up ? [a, b, c] : [a, c, b]) {
    out.position.push(point.x, point.y, style.level)
    out.normal.push(0, 0, style.up ? 1 : -1)
    out.kind.push(style.kind)
    out.shade.push(style.shade)
  }
}

function cap(region: Region, style: CapStyle, out: Buffers): void {
  for (const poly of region) {
    const [outer, ...holes] = poly
    if (outer === undefined || outer.length < 3) continue
    const contour = outer.map(([x, y]) => new Vector2(x, y))
    const inner = holes.map((hole) => hole.map(([x, y]) => new Vector2(x, y)))
    const points = [...contour, ...inner.flat()]
    for (const face of ShapeUtils.triangulateShape(contour, inner))
      triangle(points, face, style, out)
  }
}

function outline(region: Region, level: number, before: Region | null, out: Buffers): void {
  for (const poly of region)
    for (const ring of poly)
      ring.forEach((a, index) => {
        const b = ring[(index + 1) % ring.length] ?? a
        const fresh =
          before !== null && !onBoundary(before, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, TOLERANCE)
        out.line.push(a[0], a[1], level, b[0], b[1], level)
        out.lineKind.push(fresh ? FRESH : MACHINED, fresh ? FRESH : MACHINED)
      })
}

interface CapContext {
  readonly out: Buffers
  readonly level: number
  readonly up: boolean
  readonly raw: boolean
  readonly shade: number
}

function faces(current: Region, before: Region | null, context: CapContext): void {
  const { out, level, up, raw, shade } = context
  if (current.length === 0) return
  const style = (kind: number): CapStyle => ({ level, up, kind, shade })
  if (raw) cap(current, style(RAW), out)
  else if (before === null || before === current) cap(current, style(MACHINED), out)
  else if (before.length === 0) cap(current, style(FRESH), out)
  else {
    cap(meetRegions(current, before), style(MACHINED), out)
    cap(cutRegion(current, [before]), style(FRESH), out)
  }
  outline(current, level, raw ? null : before, out)
}

interface Build {
  readonly out: Buffers
  readonly now: Sampler
  readonly past: Sampler | null
  readonly blank: StockBox
  readonly stock: StockBox
  readonly shade: (z: number) => number
}

function walls(build: Build, low: number, high: number): void {
  const middle = (low + high) / 2
  const context: WallContext = {
    out: build.out,
    low,
    high,
    before: build.past === null ? null : build.past(middle),
    blank: build.blank,
    stock: build.stock,
    shade: build.shade,
  }
  for (const poly of build.now(middle))
    poly.forEach((ring, order) => {
      wallRing(ring, order === 0, context)
    })
}

function caps(build: Build, level: number): void {
  const { out, now, past, blank } = build
  const near = (a: number, b: number) => Math.abs(a - b) < TOLERANCE
  const below = now(level - DELTA)
  const above = now(level + DELTA)
  const pastBelow = past === null ? null : past(level - DELTA)
  const pastAbove = past === null ? null : past(level + DELTA)
  const known = pastBelow !== null && pastAbove !== null
  faces(exposed(below, above), known ? exposed(pastBelow, pastAbove) : null, {
    out,
    level,
    up: true,
    raw: near(level, blank.z1),
    shade: build.shade(level),
  })
  faces(exposed(above, below), known ? exposed(pastAbove, pastBelow) : null, {
    out,
    level,
    up: false,
    raw: near(level, blank.z0),
    shade: 1,
  })
}

export function buildStageMesh(
  profile: PartProfile,
  state: StageState,
  previous: StageState | null,
  blank: StockBox,
): StageMesh {
  const out: Buffers = { position: [], normal: [], kind: [], shade: [], line: [], lineKind: [] }
  const reach = Math.max(profile.top - profile.base, 1) * 0.5
  const build: Build = {
    out,
    now: sampler(profile, state),
    past: previous === null ? null : sampler(profile, previous),
    blank,
    stock: state.stock,
    shade: (z) => 1 - 0.5 * (1 - Math.exp(-Math.max(state.stock.z1 - z, 0) / reach)),
  }
  const levels = stageLevels(profile, state)
  levels.forEach((level, index) => {
    const next = levels[index + 1]
    if (next !== undefined) walls(build, level, next)
    caps(build, level)
  })
  const solid = new BufferGeometry()
  solid.setAttribute("position", new Float32BufferAttribute(out.position, 3))
  solid.setAttribute("normal", new Float32BufferAttribute(out.normal, 3))
  solid.setAttribute("aKind", new Float32BufferAttribute(out.kind, 1))
  solid.setAttribute("aShade", new Float32BufferAttribute(out.shade, 1))
  const edges = new BufferGeometry()
  edges.setAttribute("position", new Float32BufferAttribute(out.line, 3))
  edges.setAttribute("aKind", new Float32BufferAttribute(out.lineKind, 1))
  return { solid, edges }
}
