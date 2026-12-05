import {
  type BufferGeometry,
  type Camera,
  type Group,
  type LineBasicMaterial,
  type Object3D,
  Vector3,
} from "three"
import type { LineMaterial } from "three/addons/lines/LineMaterial.js"
import { sceneDark, scenePalette } from "../materials/palette"

export const SCALES = ["along", "across", "height"] as const

export type ScaleName = (typeof SCALES)[number]

export type RulerMaterials = Record<ScaleName | "signal", LineMaterial> & {
  readonly guide: LineBasicMaterial
}

export interface Sides {
  front: boolean | null
  left: boolean | null
  tick: number | null
}

const MARGIN = 0.4
const start = new Vector3()
const end = new Vector3()

export function chooseSides(sides: Sides, local: Vector3): void {
  sides.front = sides.front === null ? local.z >= 0 : local.z > (sides.front ? -MARGIN : MARGIN)
  sides.left = sides.left === null ? local.x < 0 : local.x < (sides.left ? MARGIN : -MARGIN)
}

export function approach(current: number, goal: number, delta: number, rate = 10): number {
  return current + (goal - current) * (1 - Math.exp(-rate * Math.min(delta, 0.05)))
}

export function scaleFade(
  node: Object3D,
  half: number,
  ticks: number,
  camera: Camera,
  width: number,
  height: number,
): number {
  node.localToWorld(start.set(-half, 0, 0)).project(camera)
  node.localToWorld(end.set(half, 0, 0)).project(camera)
  const length = Math.hypot(((end.x - start.x) / 2) * width, ((end.y - start.y) / 2) * height)
  return Math.min(Math.max((length / Math.max(ticks, 1) - 3) / 5, 0), 1)
}

export function paint(
  materials: RulerMaterials,
  fades: ReadonlyMap<string, number>,
  width: number,
  height: number,
): void {
  const palette = scenePalette()
  const dark = sceneDark()
  for (const name of SCALES) {
    const material = materials[name]
    material.color.copy(palette.steel)
    material.opacity = (dark ? 1 : 0.9) * (fades.get(name) ?? 1)
    material.linewidth = dark ? 2 : 1
    material.resolution.set(width, height)
  }
  materials.signal.color.copy(palette.signal)
  materials.signal.linewidth = dark ? 2.5 : 1.25
  materials.signal.resolution.set(width, height)
  materials.guide.color.copy(palette.signal)
}

export interface RulerParts {
  readonly root: Group
  readonly row: Group
  readonly column: Group
  readonly post: Group
  readonly stem: Group
}

export interface RulerBox {
  readonly width: number
  readonly depth: number
  readonly height: number
  readonly scale: number
  readonly base: number
  readonly step: number
  readonly rise: number
  readonly gap: number
}

const SKIN = 0.004

function tickTurn(sides: Sides, post: Group, local: Vector3): number {
  const dx = local.x - post.position.x
  const dz = local.z - post.position.z
  const out =
    (Math.sign(post.position.x) * dz - Math.sign(post.position.z) * dx) / (Math.hypot(dx, dz) || 1)
  const keep = sides.tick === null ? 0 : sides.tick > 0 ? -0.2 : 0.2
  const sign = out > keep ? 1 : -1
  sides.tick = sign
  return Math.atan2(sign * dz, -sign * dx)
}

export function placeParts(
  parts: RulerParts,
  sides: Sides,
  local: Vector3,
  box: RulerBox,
  delta: number,
  first: boolean,
): void {
  const z = (sides.front === true ? 1 : -1) * ((box.depth * box.scale) / 2 + box.gap)
  const x = (sides.left === true ? -1 : 1) * ((box.width * box.scale) / 2 + box.gap)
  const { row, column, post } = parts
  row.position.z = first ? z : approach(row.position.z, z, delta)
  column.position.x = first ? x : approach(column.position.x, x, delta)
  row.scale.z = row.position.z >= 0 ? 1 : -1
  column.scale.z = column.position.x >= 0 ? 1 : -1
  post.position.set(column.position.x, box.base + (box.height * box.scale) / 2, row.position.z)
  post.rotation.y = tickTurn(sides, post, local)
}

export function fadeParts(
  parts: RulerParts,
  box: RulerBox,
  fades: Map<string, number>,
  camera: Camera,
  view: { readonly width: number; readonly height: number },
  delta: number,
  first: boolean,
): void {
  const spans = [
    ["along", parts.row, box.width, box.step],
    ["across", parts.column, box.depth, box.step],
    ["height", parts.stem, box.height, box.rise],
  ] as const
  for (const [name, node, length, step] of spans) {
    const half = (length * box.scale) / 2
    const goal = scaleFade(node, half, length / (step / 2), camera, view.width, view.height)
    fades.set(name, first ? goal : approach(fades.get(name) ?? goal, goal, delta, 8))
  }
}

export function writeGuides(
  geometry: BufferGeometry,
  points: readonly (readonly [number, number])[],
  box: RulerBox,
  parts: RulerParts,
): void {
  const position = geometry.getAttribute("position")
  const z = parts.row.position.z
  const x = parts.column.position.x
  const top = box.base + box.height * box.scale + SKIN
  const edgeZ = Math.sign(z) * ((box.depth * box.scale) / 2 + SKIN)
  const edgeX = Math.sign(x) * ((box.width * box.scale) / 2 + SKIN)
  points.forEach(([px, pz], index) => {
    const path = [
      [px, top, pz, px, top, edgeZ, px, 0, edgeZ, px, 0, z],
      [px, top, pz, edgeX, top, pz, edgeX, 0, pz, x, 0, pz],
    ]
    path.forEach((line, part) => {
      for (let segment = 0; segment < 3; segment += 1) {
        const at = index * 12 + part * 6 + segment * 2
        const from = segment * 3
        position.setXYZ(at, line[from] ?? 0, line[from + 1] ?? 0, line[from + 2] ?? 0)
        position.setXYZ(at + 1, line[from + 3] ?? 0, line[from + 4] ?? 0, line[from + 5] ?? 0)
      }
    })
  })
  position.needsUpdate = true
  geometry.setDrawRange(0, points.length * 12)
}
