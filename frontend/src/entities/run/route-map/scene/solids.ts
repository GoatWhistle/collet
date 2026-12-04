import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  EdgesGeometry,
  LineSegments,
  type Material,
  Mesh,
} from "three"
import type { Kit } from "./materials"

const CREASE_DEGREES = 25
const ROUND_SEGMENTS = 14
export const LINE_ORDER = 2

export function outlined(kit: Kit, geometry: BufferGeometry, material: Material = kit.body): Mesh {
  const mesh = new Mesh(geometry, material)
  const edges = new LineSegments(new EdgesGeometry(geometry, CREASE_DEGREES), kit.ink)
  edges.renderOrder = LINE_ORDER
  mesh.add(edges)
  return mesh
}

export function block(
  kit: Kit,
  size: readonly [number, number, number],
  at: readonly [number, number, number],
): Mesh {
  const mesh = outlined(kit, new BoxGeometry(...size))
  mesh.position.set(...at)
  return mesh
}

export function rod(
  kit: Kit,
  radius: number,
  length: number,
  at: readonly [number, number, number],
): Mesh {
  const mesh = outlined(kit, new CylinderGeometry(radius, radius, length, ROUND_SEGMENTS))
  mesh.position.set(...at)
  return mesh
}
