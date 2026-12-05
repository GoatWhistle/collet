import { stepOf } from "@/components/three"
import type { PartProfile, StageMesh } from "@/components/three/part"

export interface Footprint {
  readonly x0: number
  readonly y0: number
  readonly z0: number
  readonly x1: number
  readonly y1: number
  readonly z1: number
}

export interface RulerGrid {
  readonly cell: number
  readonly origin: readonly [number, number]
  readonly offset: readonly [number, number]
}

export function footprintOf(profile: PartProfile, mesh: StageMesh | undefined): Footprint {
  const [x0, y0, x1, y1] = profile.bounds
  const own = { x0, y0, z0: profile.base, x1, y1, z1: profile.top }
  if (mesh === undefined) return own
  if (mesh.solid.boundingBox === null) mesh.solid.computeBoundingBox()
  const box = mesh.solid.boundingBox
  if (box === null || box.isEmpty()) return own
  const { min, max } = box
  return { x0: min.x, y0: min.y, z0: min.z, x1: max.x, y1: max.y, z1: max.z }
}

export function rulerGrid(
  profile: PartProfile,
  foot: Footprint,
  scale: number,
  turned: boolean,
  flipped: boolean,
): RulerGrid {
  const [px0, py0, px1, py1] = profile.bounds
  const cx = (px0 + px1) / 2
  const cy = (py0 + py1) / 2
  const cell = (stepOf(Math.max(foot.x1 - foot.x0, foot.y1 - foot.y0)) / 2) * scale
  const lx = (foot.x0 - cx) * scale * (flipped && !turned ? -1 : 1)
  const lz = -(foot.y0 - cy) * scale * (flipped && turned ? -1 : 1)
  return {
    cell,
    origin: turned ? [lz, -lx] : [lx, lz],
    offset: [((foot.x0 + foot.x1) / 2 - cx) * scale, -((foot.y0 + foot.y1) / 2 - cy) * scale],
  }
}
