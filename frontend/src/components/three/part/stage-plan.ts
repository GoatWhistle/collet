import { type Feature, LEVEL_EPSILON, type PartProfile } from "./part-profile"
import { cutRegion, joinRegions, meetRegions, type Region, rectRegion, scaleRing } from "./rings"

export interface StageCut {
  readonly faces: ReadonlySet<string>
  readonly envelope: boolean
  readonly toolDiameters: readonly number[]
}

export interface StockBox {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
  readonly z0: number
  readonly z1: number
}

export interface Removal {
  readonly feature: Feature
  readonly region: Region
}

export interface StageState {
  readonly stock: StockBox
  readonly shaped: boolean
  readonly removals: readonly Removal[]
  readonly changed: boolean
}

export function finalBox(profile: PartProfile): StockBox {
  const [x0, y0, x1, y1] = profile.bounds
  return { x0, y0, x1, y1, z0: profile.base, z1: profile.top }
}

export function blankBox(profile: PartProfile, blank: readonly number[] | null): StockBox {
  const box = finalBox(profile)
  const size = [box.x1 - box.x0, box.y1 - box.y0, box.z1 - box.z0]
  const fallback = Math.max(...size) * 0.03
  const margin = size.map((value, axis) => {
    const given = blank?.[axis]
    return given !== undefined && given > value ? (given - value) / 2 : fallback
  })
  const [mx = 0, my = 0, mz = 0] = margin
  return {
    x0: box.x0 - mx,
    y0: box.y0 - my,
    x1: box.x1 + mx,
    y1: box.y1 + my,
    z0: box.z0 - mz,
    z1: box.z1 + mz,
  }
}

type Side = keyof StockBox

const SIDES: Record<string, readonly [Side, Side]> = {
  x: ["x0", "x1"],
  y: ["y0", "y1"],
  z: ["z0", "z1"],
}

function trimmed(profile: PartProfile, stock: StockBox, faces: ReadonlySet<string>): StockBox {
  const box = finalBox(profile)
  const next = { ...stock }
  for (const plane of profile.geometry.planes) {
    const sides = faces.has(plane.face_id) ? SIDES[plane.orientation] : undefined
    for (const side of sides ?? [])
      if (Math.abs(plane.level - box[side]) < LEVEL_EPSILON) next[side] = box[side]
  }
  return next
}

function reduced(feature: Feature, diameters: readonly number[], last: boolean): Region {
  if (feature.radius === null || last) return feature.region
  const limit = feature.radius * 2
  const fitting = diameters.filter((value) => value > 0 && value < limit - 1e-3)
  const reaching = diameters.some((value) => Math.abs(value - limit) <= 1e-3)
  const ring = feature.region[0]?.[0]
  if (reaching || fitting.length === 0 || ring === undefined) return feature.region
  return [[scaleRing(ring, Math.max(...fitting) / limit)]]
}

function sameBox(a: StockBox, b: StockBox): boolean {
  return (Object.keys(a) as (keyof StockBox)[]).every((key) => a[key] === b[key])
}

interface Plan {
  readonly profile: PartProfile
  readonly lastUse: ReadonlyMap<Feature, number>
  readonly loose: readonly Feature[]
}

function advance(plan: Plan, previous: StageState, cut: StageCut, index: number): StageState {
  const { profile, lastUse, loose } = plan
  const stock = cut.envelope ? finalBox(profile) : trimmed(profile, previous.stock, cut.faces)
  const removals = new Map(previous.removals.map((item) => [item.feature, item]))
  const shaping = cut.envelope && !previous.shaped
  const wanted = [
    ...profile.features
      .filter((feature) => feature.faces.some((face) => cut.faces.has(face)))
      .map((feature) => ({
        feature,
        region: reduced(feature, cut.toolDiameters, lastUse.get(feature) === index),
      })),
    ...(shaping ? loose.map((feature) => ({ feature, region: feature.region })) : []),
  ]
  const taken = wanted.filter((item) => removals.get(item.feature)?.region !== item.region)
  for (const item of taken) removals.set(item.feature, item)
  return {
    stock,
    shaped: previous.shaped || cut.envelope,
    removals: [...removals.values()],
    changed: taken.length > 0 || shaping || !sameBox(stock, previous.stock),
  }
}

export function planStages(
  profile: PartProfile,
  blank: readonly number[] | null,
  cuts: readonly StageCut[],
  reserved: ReadonlySet<string>,
): StageState[] {
  const lastUse = new Map<Feature, number>()
  cuts.forEach((cut, index) => {
    for (const feature of profile.features)
      if (feature.faces.some((face) => cut.faces.has(face))) lastUse.set(feature, index)
  })
  const loose = profile.features.filter(
    (feature) => !lastUse.has(feature) && !feature.faces.some((face) => reserved.has(face)),
  )
  const plan: Plan = { profile, lastUse, loose }
  const states: StageState[] = [
    { stock: blankBox(profile, blank), shaped: false, removals: [], changed: true },
  ]
  cuts.forEach((cut, index) => {
    const previous = states[index]
    if (previous !== undefined) states.push(advance(plan, previous, cut, index))
  })
  return states
}

export function finishedState(profile: PartProfile): StageState {
  return {
    stock: finalBox(profile),
    shaped: true,
    removals: profile.features.map((feature) => ({ feature, region: feature.region })),
    changed: false,
  }
}

export function stageLevels(profile: PartProfile, state: StageState): number[] {
  const { z0, z1 } = state.stock
  const raw = [
    z0,
    z1,
    ...profile.layers.map((layer) => layer.level),
    ...profile.voids.map((item) => item.high),
    ...state.removals.flatMap((item) => [item.feature.low, item.feature.high]),
  ].filter(
    (value) => Number.isFinite(value) && value >= z0 - LEVEL_EPSILON && value <= z1 + LEVEL_EPSILON,
  )
  return [...raw]
    .sort((a, b) => a - b)
    .filter((value, index, all) => index === 0 || value - (all[index - 1] ?? 0) > LEVEL_EPSILON)
}

const sections = new WeakMap<PartProfile, Map<string, Region>>()
const regionIds = new WeakMap<Region, number>()
let nextRegionId = 1

function regionId(region: Region): number {
  const known = regionIds.get(region)
  if (known !== undefined) return known
  nextRegionId += 1
  regionIds.set(region, nextRegionId)
  return nextRegionId
}

function compute(profile: PartProfile, state: StageState, z: number): Region {
  const { stock } = state
  const final =
    z > profile.base && z < profile.top
      ? cutRegion(
          joinRegions(
            profile.layers.filter((layer) => layer.level > z).map((layer) => layer.region),
          ),
          profile.voids.filter((item) => item.high > z).map((item) => item.region),
        )
      : []
  const frame = rectRegion(stock.x0, stock.y0, stock.x1, stock.y1)
  const outline = state.shaped ? meetRegions(frame, profile.silhouette) : frame
  const stockSection = cutRegion(
    outline,
    state.removals
      .filter((item) => item.feature.low < z && item.feature.high > z)
      .map((item) => item.region),
  )
  return joinRegions([stockSection, final])
}

const NOTHING: Region = []

export function sectionAt(profile: PartProfile, state: StageState, z: number): Region {
  const { stock } = state
  if (z < stock.z0 || z > stock.z1) return NOTHING
  const inside = z > profile.base && z < profile.top
  const signature = [
    stock.x0,
    stock.y0,
    stock.x1,
    stock.y1,
    state.shaped ? 1 : 0,
    inside ? profile.layers.map((layer) => (layer.level > z ? 1 : 0)).join("") : "",
    inside ? profile.voids.map((item) => (item.high > z ? 1 : 0)).join("") : "",
    state.removals
      .filter((item) => item.feature.low < z && item.feature.high > z)
      .map((item) => regionId(item.region))
      .sort((a, b) => a - b)
      .join("."),
  ].join("|")
  const cache = sections.get(profile) ?? new Map<string, Region>()
  sections.set(profile, cache)
  const hit = cache.get(signature)
  if (hit !== undefined) return hit
  const region = compute(profile, state, z)
  cache.set(signature, region)
  return region
}
