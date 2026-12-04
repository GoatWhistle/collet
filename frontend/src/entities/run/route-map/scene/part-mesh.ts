import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LineSegments,
  type Material,
  Mesh,
  Path,
  Shape,
  ShapeUtils,
  Vector2,
} from "three"
import type { PartGeometry } from "../../run.types"
import type { Kit } from "./materials"
import { LINE_ORDER, outlined } from "./solids"

const MM_SPAN = 2.3
const EPSILON = 1e-3
const QUARTER_TURN = Math.PI / 2
const HOLE_SEGMENTS = 28
const HOLE_INSET = 0.97
const FULL_CIRCLE_TOLERANCE = 0.05

type Loop = readonly (readonly number[])[]
type Triple = readonly [number, number, number]

function triple(values: readonly number[]): Triple {
  return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0]
}

function points(loop: Loop): Vector2[] {
  return loop.map((point) => new Vector2(point[0] ?? 0, point[1] ?? 0))
}

function shapeOf(loops: readonly Loop[]): Shape | null {
  const rings = loops.map(points).filter((ring) => ring.length >= 3)
  const outer = rings.reduce<Vector2[] | null>(
    (best, ring) =>
      best === null || Math.abs(ShapeUtils.area(ring)) > Math.abs(ShapeUtils.area(best))
        ? ring
        : best,
    null,
  )
  if (outer === null) return null
  const shape = new Shape(outer)
  for (const ring of rings) if (ring !== outer) shape.holes.push(new Path(ring))
  return shape
}

function quad(a: Triple, b: Triple, c: Triple, d: Triple): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([...a, ...b, ...c, ...d], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  return geometry
}

function wallCorners(plane: PartGeometry["planes"][number]): [Triple, Triple, Triple, Triple] {
  const low = triple(plane.box.low)
  const high = triple(plane.box.high)
  if (plane.orientation === "x")
    return [
      [low[0], low[1], low[2]],
      [low[0], high[1], low[2]],
      [low[0], high[1], high[2]],
      [low[0], low[1], high[2]],
    ]
  return [
    [low[0], low[1], low[2]],
    [high[0], low[1], low[2]],
    [high[0], low[1], high[2]],
    [low[0], low[1], high[2]],
  ]
}

function edgeLines(geometry: PartGeometry): number[] {
  const lines: number[] = []
  const push = (a: Triple, b: Triple) => lines.push(...a, ...b)
  for (const outline of geometry.outlines)
    for (const loop of outline.loops)
      loop.forEach((point, index) => {
        const next = loop[(index + 1) % loop.length] ?? point
        push(
          [point[0] ?? 0, point[1] ?? 0, outline.level],
          [next[0] ?? 0, next[1] ?? 0, outline.level],
        )
      })
  for (const plane of geometry.planes) {
    if (plane.orientation !== "x" && plane.orientation !== "y") continue
    const corners = wallCorners(plane)
    corners.forEach((corner, index) => {
      push(corner, corners[(index + 1) % corners.length] ?? corner)
    })
  }
  return lines
}

function holeLiner(cylinder: PartGeometry["cylinders"][number], material: Material): Mesh | null {
  const low = triple(cylinder.box.low)
  const high = triple(cylinder.box.high)
  const diameter = cylinder.radius * 2
  const full =
    Math.abs(high[0] - low[0] - diameter) < diameter * FULL_CIRCLE_TOLERANCE &&
    Math.abs(high[1] - low[1] - diameter) < diameter * FULL_CIRCLE_TOLERANCE
  if (cylinder.axis !== "z" || !full) return null
  const radius = cylinder.radius * HOLE_INSET
  const mesh = new Mesh(
    new CylinderGeometry(radius, radius, high[2] - low[2], HOLE_SEGMENTS, 1, true),
    material,
  )
  mesh.rotation.x = QUARTER_TURN
  mesh.position.set(
    cylinder.axis_point[0] ?? 0,
    cylinder.axis_point[1] ?? 0,
    (low[2] + high[2]) / 2,
  )
  return mesh
}

function prisms(kit: Kit, geometry: PartGeometry, faces: ReadonlySet<string>, feature: Material) {
  const base = geometry.box.low[2] ?? 0
  return geometry.outlines.flatMap((outline) => {
    const depth = outline.level - base
    const shape = depth > EPSILON ? shapeOf(outline.loops) : null
    if (shape === null) return []
    const prism = new Mesh(
      new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 }),
      [faces.has(outline.face_id) ? feature : kit.body, kit.body],
    )
    prism.position.z = base
    return [prism]
  })
}

function overlays(geometry: PartGeometry, faces: ReadonlySet<string>, feature: Material): Mesh[] {
  const walls = geometry.planes
    .filter((plane) => faces.has(plane.face_id))
    .filter((plane) => plane.orientation === "x" || plane.orientation === "y")
    .map((plane) => new Mesh(quad(...wallCorners(plane)), feature))
  const liners = geometry.cylinders
    .filter((cylinder) => faces.has(cylinder.face_id))
    .flatMap((cylinder) => holeLiner(cylinder, feature) ?? [])
  return [...walls, ...liners]
}

function modelSolid(
  kit: Kit,
  geometry: PartGeometry,
  faces: ReadonlySet<string>,
  feature: Material,
): Group | null {
  const bodies = prisms(kit, geometry, faces, feature)
  if (bodies.length === 0) return null
  const lineGeometry = new BufferGeometry()
  lineGeometry.setAttribute("position", new Float32BufferAttribute(edgeLines(geometry), 3))
  const lines = new LineSegments(lineGeometry, kit.ink)
  lines.renderOrder = LINE_ORDER
  return new Group().add(...bodies, ...overlays(geometry, faces, feature), lines)
}

export function workpieceScale(blankMm: readonly number[]): number {
  return MM_SPAN / Math.max(blankMm[0] ?? 1, blankMm[1] ?? 1, 1)
}

export function boxWorkpiece(kit: Kit, sizeMm: readonly number[], scale: number): Group {
  const [x, y, z] = triple(sizeMm)
  const mesh = outlined(kit, new BoxGeometry(x * scale, z * scale, y * scale))
  mesh.position.y = (z * scale) / 2
  return new Group().add(mesh)
}

export function partWorkpiece(
  kit: Kit,
  geometry: PartGeometry,
  faces: ReadonlySet<string>,
  feature: Material,
  scale: number,
): Group | null {
  const solid = modelSolid(kit, geometry, faces, feature)
  if (solid === null) return null
  const low = triple(geometry.box.low)
  const high = triple(geometry.box.high)
  solid.position.set(-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2])
  const turned = new Group().add(solid)
  turned.rotation.x = -QUARTER_TURN
  turned.scale.setScalar(scale)
  return new Group().add(turned)
}
