import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  type LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  Path,
  Shape,
  ShapeUtils,
  Vector2,
} from "three"
import type { usePartGeometry } from "@/lib/api"

export type PartGeometry = NonNullable<ReturnType<typeof usePartGeometry>["data"]>

type Loop = readonly (readonly number[])[]
type Triple = readonly [number, number, number]

const EPSILON = 1e-3
const HOLE_SEGMENTS = 32
const FULL_CIRCLE = 0.05

function triple(values: readonly number[]): Triple {
  return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0]
}

function shapeOf(loops: readonly Loop[]): Shape | null {
  const rings = loops
    .map((loop) => loop.map((point) => new Vector2(point[0] ?? 0, point[1] ?? 0)))
    .filter((ring) => ring.length >= 3)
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

function wallCorners(plane: PartGeometry["planes"][number]): Triple[] {
  const [lx, ly, lz] = triple(plane.box.low)
  const [hx, hy, hz] = triple(plane.box.high)
  if (plane.orientation === "x")
    return [
      [lx, ly, lz],
      [lx, hy, lz],
      [lx, hy, hz],
      [lx, ly, hz],
    ]
  return [
    [lx, ly, lz],
    [hx, ly, lz],
    [hx, ly, hz],
    [lx, ly, hz],
  ]
}

function edgePositions(geometry: PartGeometry): number[] {
  const lines: number[] = []
  for (const outline of geometry.outlines)
    for (const loop of outline.loops)
      loop.forEach((point, index) => {
        const next = loop[(index + 1) % loop.length] ?? point
        lines.push(
          point[0] ?? 0,
          point[1] ?? 0,
          outline.level,
          next[0] ?? 0,
          next[1] ?? 0,
          outline.level,
        )
      })
  for (const plane of geometry.planes) {
    if (plane.orientation !== "x" && plane.orientation !== "y") continue
    const corners = wallCorners(plane)
    corners.forEach((corner, index) => {
      lines.push(...corner, ...(corners[(index + 1) % corners.length] ?? corner))
    })
  }
  return lines
}

function wall(plane: PartGeometry["planes"][number], material: Material): Mesh {
  const [a, b, c, d] = wallCorners(plane)
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([...(a ?? []), ...(b ?? []), ...(c ?? []), ...(d ?? [])], 3),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.computeVertexNormals()
  return new Mesh(geometry, material)
}

function holeLiner(cylinder: PartGeometry["cylinders"][number], material: Material): Mesh | null {
  const [lx, ly, lz] = triple(cylinder.box.low)
  const [hx, hy, hz] = triple(cylinder.box.high)
  const diameter = cylinder.radius * 2
  const full =
    Math.abs(hx - lx - diameter) < diameter * FULL_CIRCLE &&
    Math.abs(hy - ly - diameter) < diameter * FULL_CIRCLE
  if (cylinder.axis !== "z" || !full) return null
  const radius = cylinder.radius * 0.97
  const mesh = new Mesh(
    new CylinderGeometry(radius, radius, hz - lz, HOLE_SEGMENTS, 1, true),
    material,
  )
  mesh.rotation.x = Math.PI / 2
  mesh.position.set(cylinder.axis_point[0] ?? 0, cylinder.axis_point[1] ?? 0, (lz + hz) / 2)
  return mesh
}

export interface PartMaterials {
  readonly body: Material
  readonly feature: Material
  readonly edge: LineBasicMaterial
}

function prisms(
  geometry: PartGeometry,
  faces: ReadonlySet<string>,
  materials: PartMaterials,
): Mesh[] {
  const base = geometry.box.low[2] ?? 0
  return geometry.outlines.flatMap((outline) => {
    const depth = outline.level - base
    const shape = depth > EPSILON ? shapeOf(outline.loops) : null
    if (shape === null) return []
    const prism = new Mesh(
      new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }),
      [faces.has(outline.face_id) ? materials.feature : materials.body, materials.body],
    )
    prism.position.z = base
    return [prism]
  })
}

function overlays(geometry: PartGeometry, faces: ReadonlySet<string>, feature: Material): Mesh[] {
  const walls = geometry.planes
    .filter((plane) => faces.has(plane.face_id))
    .filter((plane) => plane.orientation === "x" || plane.orientation === "y")
    .map((plane) => wall(plane, feature))
  const liners = geometry.cylinders
    .filter((cylinder) => faces.has(cylinder.face_id))
    .flatMap((cylinder) => holeLiner(cylinder, feature) ?? [])
  return [...walls, ...liners]
}

export function buildPartSolid(
  geometry: PartGeometry,
  faces: ReadonlySet<string>,
  materials: PartMaterials,
): Group {
  const lines = new BufferGeometry()
  lines.setAttribute("position", new Float32BufferAttribute(edgePositions(geometry), 3))
  return new Group().add(
    ...prisms(geometry, faces, materials),
    ...overlays(geometry, faces, materials.feature),
    new LineSegments(lines, materials.edge),
  )
}

export function disposeSolid(group: Group): void {
  group.traverse((node) => {
    if (node instanceof Mesh || node instanceof LineSegments) node.geometry.dispose()
  })
}

export function partSpan(geometry: PartGeometry): number {
  const [lx, ly, lz] = triple(geometry.box.low)
  const [hx, hy, hz] = triple(geometry.box.high)
  return Math.max(hx - lx, hy - ly, hz - lz, 1)
}
