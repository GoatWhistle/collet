import { Group, Mesh, PlaneGeometry } from "three"
import type { PartGeometry } from "../../run.types"
import { type ModelKind, machineModel } from "./machines"
import { type Kit, type Level, padMaterial, ribbonMaterial, surfaceMaterial } from "./materials"
import { boxWorkpiece, partWorkpiece, workpieceScale } from "./part-mesh"

export interface LineStation {
  readonly kind: ModelKind
  readonly faces: ReadonlySet<string>
}

export interface LineContent {
  readonly stations: readonly LineStation[]
  readonly geometry: PartGeometry | null
  readonly blankMm: readonly number[]
  readonly partMm: readonly number[]
  readonly vertical: boolean
}

export interface BuiltStation {
  readonly group: Group
  readonly select: Level
  readonly fixed: boolean
  readonly linked: boolean
}

export interface BuiltLine {
  readonly root: Group
  readonly stations: readonly BuiltStation[]
  readonly links: readonly Level[]
}

const PAD = 4.5
const PITCH_ACROSS = 7.4
const PITCH_DOWN = 11.6
const RIBBON_WIDTH = 0.9
const STATION_TURN = Math.PI / 6
const QUARTER_TURN = Math.PI / 2
const PAD_LIFT = 0.01
const RIBBON_ORDER = 0
const PAD_ORDER = 1

function flat(geometry: PlaneGeometry, material: Mesh["material"], order: number): Mesh {
  const mesh = new Mesh(geometry, material)
  mesh.rotation.x = -QUARTER_TURN
  mesh.renderOrder = order
  return mesh
}

function workpiece(kit: Kit, content: LineContent, station: LineStation, select: Level) {
  const scale = workpieceScale(content.blankMm)
  if (station.kind === "blank") return boxWorkpiece(kit, content.blankMm, scale)
  const tone = station.kind === "blocked" ? "danger" : "accent"
  const feature = surfaceMaterial(kit, 1, select, tone)
  const model =
    content.geometry === null
      ? null
      : partWorkpiece(kit, content.geometry, station.faces, feature, scale)
  return model ?? boxWorkpiece(kit, content.partMm, scale)
}

function buildStation(kit: Kit, content: LineContent, station: LineStation): BuiltStation {
  const blocked = station.kind === "blocked"
  const select = { value: blocked ? 1 : 0 }
  const group = new Group()
  group.rotation.y = STATION_TURN
  const pad = flat(
    new PlaneGeometry(PAD, PAD),
    padMaterial(kit.palette, PAD, select, blocked ? "danger" : "accent"),
    PAD_ORDER,
  )
  pad.position.y = PAD_LIFT
  const model = machineModel(kit, station.kind)
  const piece = workpiece(kit, content, station, select)
  piece.position.set(...model.seat)
  group.add(pad, model.group, piece)
  return { group, select, fixed: blocked, linked: !blocked }
}

export function buildLine(kit: Kit, content: LineContent): BuiltLine {
  const root = new Group()
  const pitch = content.vertical ? PITCH_DOWN : PITCH_ACROSS
  const middle = ((content.stations.length - 1) * pitch) / 2
  const place = (index: number, target: Group) => {
    const offset = index * pitch - middle
    if (content.vertical) target.position.z = offset
    else target.position.x = offset
  }
  const stations = content.stations.map((station, index) => {
    const built = buildStation(kit, content, station)
    place(index, built.group)
    root.add(built.group)
    return built
  })
  const links: Level[] = []
  stations.forEach((station, index) => {
    const next = stations[index + 1]
    if (next === undefined || !station.linked || !next.linked) return
    const done = { value: 0 }
    const holder = new Group()
    holder.rotation.y = content.vertical ? -QUARTER_TURN : 0
    holder.add(
      flat(
        new PlaneGeometry(pitch, RIBBON_WIDTH),
        ribbonMaterial(kit.palette, pitch, RIBBON_WIDTH, done),
        RIBBON_ORDER,
      ),
    )
    place(index + 0.5, holder)
    root.add(holder)
    links.push(done)
  })
  return { root, stations, links }
}

export function disposeLine(line: BuiltLine, kit: Kit): void {
  const shared = new Set<unknown>([kit.body, kit.ink, kit.faintInk])
  line.root.traverse((node) => {
    const mesh = node as Partial<Mesh>
    mesh.geometry?.dispose()
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) if (!shared.has(material)) material?.dispose()
  })
}
