import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
} from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

export type Vec3 = readonly [number, number, number]
export type Profile = readonly (readonly [number, number])[]

const ORIGIN: Vec3 = [0, 0, 0]
const UNIT: Vec3 = [1, 1, 1]
const cache = new Map<string, BufferGeometry>()

export function shared(key: string, build: () => BufferGeometry): BufferGeometry {
  const found = cache.get(key)
  if (found !== undefined) return found
  const geometry = build()
  cache.set(key, geometry)
  return geometry
}

export function boxGeometry(size: Vec3, radius: number | undefined): BufferGeometry {
  const least = Math.min(size[0], size[1], size[2])
  const bevel = Math.min(Math.max(radius ?? 0.012, least * 0.08), least * 0.3)
  return shared(`box:${size.join(":")}:${bevel}`, () =>
    bevel < 0.002
      ? new BoxGeometry(size[0], size[1], size[2])
      : new RoundedBoxGeometry(size[0], size[1], size[2], 1, bevel),
  )
}

function rounded(profile: Profile, round: number): Vector2[] {
  const points: Vector2[] = []
  profile.forEach(([x, y], index) => {
    const here = new Vector2(x, y)
    const before = profile[index - 1]
    const after = profile[index + 1]
    if (before === undefined || after === undefined || round <= 0) {
      points.push(here)
      return
    }
    const a = new Vector2(before[0], before[1]).sub(here)
    const b = new Vector2(after[0], after[1]).sub(here)
    const cut = Math.min(round, a.length() * 0.4, b.length() * 0.4)
    if (cut < 0.0012) {
      points.push(here, here.clone())
      return
    }
    const start = here.clone().addScaledVector(a.normalize(), cut)
    const end = here.clone().addScaledVector(b.normalize(), cut)
    points.push(start, end)
  })
  return points
}

export function turnedGeometry(profile: Profile, segments = 40, round = 0.006): BufferGeometry {
  return shared(`turn:${profile.join(";")}:${segments}:${round}`, () => {
    const first = profile[0]?.[1] ?? 0
    const last = profile[profile.length - 1]?.[1] ?? 0
    const upward = first <= last ? profile : [...profile].reverse()
    const reach = Math.max(...profile.map(([x]) => x))
    const sides = Math.min(segments, Math.max(6, Math.round(reach * 200), Math.round(segments / 2)))
    return new LatheGeometry(rounded(upward, round), sides)
  })
}

function prismGeometry(bottom: number, top: number, length: number, sides: number) {
  return shared(`prism:${bottom}:${top}:${length}:${sides}`, () => {
    const solid = new CylinderGeometry(top, bottom, length, sides).toNonIndexed()
    solid.computeVertexNormals()
    solid.deleteAttribute("uv")
    return solid
  })
}

export function rodGeometry(
  radius: number,
  length: number,
  top = radius,
  segments = 32,
  bevel?: number,
): BufferGeometry {
  if (segments <= 8) return prismGeometry(radius, top, length, segments)
  const sides = Math.min(
    segments,
    Math.max(6, Math.round(Math.max(radius, top) * 200), Math.round(segments / 2)),
  )
  const h = length / 2
  const round = bevel ?? Math.min(0.012, Math.max(radius, top) * 0.14, length * 0.2)
  return turnedGeometry(
    [
      [0, -h],
      [radius, -h],
      [top, h],
      [0, h],
    ],
    sides,
    round,
  )
}

export interface Piece {
  readonly geometry: BufferGeometry
  readonly matrix: Matrix4
}

const turnBy = new Quaternion()
const euler = new Euler()
const offset = new Vector3()
const stretch = new Vector3()

export function placement(at: Vec3 = ORIGIN, rotation: Vec3 = ORIGIN, scale: Vec3 = UNIT): Matrix4 {
  turnBy.setFromEuler(euler.set(rotation[0], rotation[1], rotation[2]))
  return new Matrix4().compose(
    offset.set(at[0], at[1], at[2]),
    turnBy,
    stretch.set(scale[0], scale[1], scale[2]),
  )
}

export function piece(geometry: BufferGeometry, at?: Vec3, rotation?: Vec3, scale?: Vec3): Piece {
  return { geometry, matrix: placement(at, rotation, scale) }
}

export function box(size: Vec3, at?: Vec3, radius?: number, rotation?: Vec3): Piece {
  return piece(boxGeometry(size, radius), at, rotation)
}

export function rod(
  radius: number,
  length: number,
  at?: Vec3,
  rotation?: Vec3,
  segments = 24,
  top = radius,
): Piece {
  return piece(rodGeometry(radius, length, top, segments), at, rotation)
}

export function turn(profile: Profile, at?: Vec3, rotation?: Vec3, segments = 32): Piece {
  return piece(turnedGeometry(profile, segments), at, rotation)
}

export function moved(pieces: readonly Piece[], at?: Vec3, rotation?: Vec3, scale?: Vec3): Piece[] {
  const outer = placement(at, rotation, scale)
  return pieces.map((part) => ({
    geometry: part.geometry,
    matrix: outer.clone().multiply(part.matrix),
  }))
}

function placed(part: Piece): BufferGeometry {
  const copy = new BufferGeometry()
  copy.setAttribute("position", part.geometry.getAttribute("position").clone())
  copy.setAttribute("normal", part.geometry.getAttribute("normal").clone())
  copy.setIndex(part.geometry.index?.clone() ?? null)
  copy.applyMatrix4(part.matrix)
  return copy
}

function triangles(part: BufferGeometry, cursor: number, flip: boolean, into: number[]): void {
  const index = part.index
  const count = index === null ? part.getAttribute("position").count : index.count
  for (let at = 0; at < count; at += 3) {
    const a = cursor + (index === null ? at : index.getX(at))
    const b = cursor + (index === null ? at + 1 : index.getX(at + 1))
    const c = cursor + (index === null ? at + 2 : index.getX(at + 2))
    if (flip) into.push(a, c, b)
    else into.push(a, b, c)
  }
}

export function mergedGeometry(key: string, build: () => readonly Piece[]): BufferGeometry {
  return shared(`merge:${key}`, () => {
    const pieces = build()
    const parts = pieces.map(placed)
    const count = parts.reduce((sum, part) => sum + part.getAttribute("position").count, 0)
    const positions = new Float32Array(count * 3)
    const normals = new Float32Array(count * 3)
    const indices: number[] = []
    let cursor = 0
    parts.forEach((part, order) => {
      const position = part.getAttribute("position")
      positions.set(position.array as Float32Array, cursor * 3)
      normals.set(part.getAttribute("normal").array as Float32Array, cursor * 3)
      triangles(part, cursor, (pieces[order]?.matrix.determinant() ?? 1) < 0, indices)
      cursor += position.count
      part.dispose()
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3))
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()
    return geometry
  })
}
