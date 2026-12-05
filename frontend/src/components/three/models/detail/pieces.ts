import { type BufferGeometry, Euler, Quaternion, Vector3 } from "three"
import { box, type Piece, piece, rod, turnedGeometry, type Vec3 } from "../shapes"

export type Facing = "x" | "y" | "z" | "-x" | "-z"

const TURNS: Record<Facing, Vec3> = {
  x: [0, 0, -Math.PI / 2],
  "-x": [0, 0, Math.PI / 2],
  y: [0, 0, 0],
  z: [Math.PI / 2, 0, 0],
  "-z": [-Math.PI / 2, 0, 0],
}

const NORMALS: Record<Facing, Vec3> = {
  x: [1, 0, 0],
  "-x": [-1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1],
  "-z": [0, 0, -1],
}

export function facingTurn(facing: Facing): Vec3 {
  return TURNS[facing]
}

function lift(point: Vec3, facing: Facing, by: number): Vec3 {
  const n = NORMALS[facing]
  return [point[0] + n[0] * by, point[1] + n[1] * by, point[2] + n[2] * by]
}

export function line(from: Vec3, to: Vec3, count: number): Vec3[] {
  if (count <= 1) return [from]
  return Array.from({ length: count }, (_, index) => {
    const t = index / (count - 1)
    return [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
      from[2] + (to[2] - from[2]) * t,
    ] as const
  })
}

export function circle(count: number, radius: number, phase = 0, plane: "xz" | "xy" | "yz" = "xz") {
  return Array.from({ length: count }, (_, index): Vec3 => {
    const angle = phase + (index / count) * Math.PI * 2
    const a = Math.cos(angle) * radius
    const b = Math.sin(angle) * radius
    if (plane === "xy") return [a, b, 0]
    if (plane === "yz") return [0, a, b]
    return [a, 0, b]
  })
}

export function corners(width: number, height: number, inset: number, plane: "xy" | "yz" | "xz") {
  const w = width / 2 - inset
  const h = height / 2 - inset
  return [
    [-w, -h],
    [w, -h],
    [-w, h],
    [w, h],
  ].map(
    ([a = 0, b = 0]): Vec3 => (plane === "xy" ? [a, b, 0] : plane === "yz" ? [0, b, a] : [a, 0, b]),
  )
}

export function shifted(points: readonly Vec3[], by: Vec3): Vec3[] {
  return points.map(([x, y, z]) => [x + by[0], y + by[1], z + by[2]] as const)
}

export function capHeads(points: readonly Vec3[], size: number, facing: Facing): Piece[] {
  const profile = [
    [0, 0],
    [size, 0],
    [size, size * 0.62],
    [size * 0.82, size * 0.8],
    [0, size * 0.8],
  ] as const
  return points.map((point) => piece(turnedGeometry(profile, 8, 0), point, facingTurn(facing)))
}

export function capSockets(points: readonly Vec3[], size: number, facing: Facing): Piece[] {
  return points.map((point) =>
    rod(size * 0.46, size * 0.12, lift(point, facing, size * 0.8), facingTurn(facing), 6),
  )
}

export function hexHeads(points: readonly Vec3[], size: number, facing: Facing): Piece[] {
  return points.flatMap((point) => [
    rod(size, size * 0.62, lift(point, facing, size * 0.31), facingTurn(facing), 6),
    rod(size * 0.9, size * 0.1, lift(point, facing, size * 0.05), facingTurn(facing), 8),
  ])
}

export function louvres(width: number, height: number, count: number): Piece[] {
  const pitch = height / count
  return Array.from({ length: count }, (_, index) =>
    box(
      [width, pitch * 0.34, pitch * 0.9],
      [0, -height / 2 + pitch * (index + 0.5), pitch * 0.2],
      0,
      [-0.6, 0, 0],
    ),
  )
}

export function frame(width: number, height: number, bar: number, depth: number): Piece[] {
  return [
    box([width, bar, depth], [0, (height - bar) / 2, 0], bar * 0.3),
    box([width, bar, depth], [0, -(height - bar) / 2, 0], bar * 0.3),
    box([bar, height - bar * 2, depth], [(width - bar) / 2, 0, 0], bar * 0.3),
    box([bar, height - bar * 2, depth], [-(width - bar) / 2, 0, 0], bar * 0.3),
  ]
}

export function seams(lines: readonly (readonly [Vec3, Vec3])[], width = 0.006): Piece[] {
  return lines.map(([from, to]) => {
    const size: Vec3 = [
      Math.max(Math.abs(to[0] - from[0]), width),
      Math.max(Math.abs(to[1] - from[1]), width),
      Math.max(Math.abs(to[2] - from[2]), width),
    ]
    const at: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]
    return box(size, at, 0)
  })
}

export function curve(from: Vec3, bend: Vec3, to: Vec3, count: number): Vec3[] {
  return Array.from({ length: count }, (_, index) => {
    const t = index / Math.max(count - 1, 1)
    const u = 1 - t
    return [0, 1, 2].map(
      (axis) => u * u * (from[axis] ?? 0) + 2 * u * t * (bend[axis] ?? 0) + t * t * (to[axis] ?? 0),
    ) as unknown as Vec3
  })
}

export function oriented(points: readonly Vec3[], geometry: BufferGeometry): Piece[] {
  const up = new Vector3(0, 1, 0)
  const way = new Vector3()
  const spin = new Quaternion()
  const angles = new Euler()
  return points.map((point, index) => {
    const next = points[index + 1]
    const prev = points[index - 1] ?? point
    if (next === undefined) way.set(point[0] - prev[0], point[1] - prev[1], point[2] - prev[2])
    else way.set(next[0] - point[0], next[1] - point[1], next[2] - point[2])
    if (way.lengthSq() < 1e-12) way.set(0, 1, 0)
    spin.setFromUnitVectors(up, way.normalize())
    angles.setFromQuaternion(spin)
    return piece(geometry, point, [angles.x, angles.y, angles.z])
  })
}

export function beads(points: readonly Vec3[], radius: number): Piece[] {
  const profile = [
    [0, -radius * 0.7],
    [radius * 0.7, -radius * 0.7],
    [radius, -radius * 0.1],
    [radius * 0.82, radius * 0.6],
    [0, radius * 0.6],
  ] as const
  return oriented(points, turnedGeometry(profile, 7, 0))
}
