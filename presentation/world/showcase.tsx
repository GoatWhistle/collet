import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import { type BufferGeometry, EdgesGeometry, Euler, TorusGeometry, Float32BufferAttribute, type Group, type Mesh, type PerspectiveCamera, Quaternion, Vector3 } from "three"
import type { MaterialKit } from "@/components/three/materials/kit"
import { edgeMaterial, metalMaterial } from "@/components/three/materials/metal"
import { turnedGeometry } from "@/components/three/models/shapes"
import { PartModel } from "@/components/three/part/part-model"
import { geometryOf, type PartCode } from "./catalog"
import { director } from "./director"
import { DocsModel, dockState, GeometryModel, MachineModel } from "./factors"

export const SHOWCASE_LAYER = 1
const W = 1920
const H = 1080

type Kind = "plate" | "shaft" | "flange"

interface Slot {
  readonly kind: Kind
  readonly code: PartCode
  readonly at: readonly [number, number]
  readonly depth: number
  readonly size: number
  readonly order: number
  readonly goal: readonly [number, number]
  readonly tilt: number
  readonly turn: number
}

export const SLOTS: readonly Slot[] = [
  { kind: "plate", code: "NP-01", at: [960, 590], depth: 3.2, size: 0.72, order: 0, goal: [960, 505], tilt: 0.62, turn: -0.42 },
  { kind: "shaft", code: "NP-02", at: [430, 600], depth: 3.2, size: 0.74, order: 1, goal: [410, 505], tilt: 0.42, turn: 0.5 },
  { kind: "flange", code: "NP-03", at: [1495, 600], depth: 3.2, size: 0.66, order: 2, goal: [1510, 505], tilt: 0.78, turn: 0.3 },
]

type FactorKind = "geometry" | "docs" | "machine"

interface Factor {
  readonly kind: FactorKind
  readonly at: readonly [number, number]
  readonly depth: number
  readonly size: number
  readonly tilt: number
  readonly turn: number
  readonly sway: number
}

const DOCK: readonly (readonly [number, number])[] = [
  [288, 372],
  [288, 602],
  [288, 832],
]
const DOCK_SIZE = 0.24
const lin = (value: number) => 1 - Math.pow(1 - clamp(value), 0.25)
const HUB: readonly [number, number] = [960, 614]

export const FACTORS: readonly Factor[] = [
  { kind: "geometry", at: [410, 505], depth: 3.2, size: 0.54, tilt: 0.36, turn: -0.55, sway: 0.45 },
  { kind: "docs", at: [960, 505], depth: 3.2, size: 0.54, tilt: 0.36, turn: -0.08, sway: 0.16 },
  { kind: "machine", at: [1510, 505], depth: 3.2, size: 0.54, tilt: 0.36, turn: -0.6, sway: 0.3 },
]

const SHAFT = turnedGeometry(
  [
    [0, -0.495],
    [0.022, -0.495],
    [0.03, -0.505],
    [0.07, -0.505],
    [0.085, -0.49],
    [0.085, -0.36],
    [0.1, -0.36],
    [0.115, -0.345],
    [0.115, -0.26],
    [0.104, -0.26],
    [0.104, -0.235],
    [0.115, -0.235],
    [0.115, -0.06],
    [0.135, -0.06],
    [0.15, -0.045],
    [0.15, 0.115],
    [0.135, 0.13],
    [0.12, 0.13],
    [0.12, 0.35],
    [0.088, 0.355],
    [0.088, 0.370],
    [0.081, 0.378],
    [0.088, 0.386],
    [0.088, 0.388],
    [0.081, 0.396],
    [0.088, 0.404],
    [0.088, 0.406],
    [0.081, 0.414],
    [0.088, 0.422],
    [0.088, 0.424],
    [0.081, 0.432],
    [0.088, 0.440],
    [0.088, 0.442],
    [0.081, 0.450],
    [0.088, 0.458],
    [0.088, 0.460],
    [0.081, 0.468],
    [0.088, 0.476],
    [0.088, 0.478],
    [0.081, 0.486],
    [0.088, 0.494],
    [0.088, 0.49],
    [0.074, 0.505],
    [0.03, 0.505],
    [0.022, 0.495],
    [0, 0.495],
  ],
  96,
  0.003,
)

const FLANGE = turnedGeometry(
  [
    [0.11, -0.06],
    [0.4, -0.06],
    [0.42, -0.04],
    [0.42, 0.03],
    [0.4, 0.05],
    [0.245, 0.05],
    [0.225, 0.07],
    [0.225, 0.175],
    [0.205, 0.195],
    [0.14, 0.195],
    [0.115, 0.17],
    [0.11, -0.06],
  ],
  128,
  0.003,
)

const finish = (geometry: BufferGeometry) => {
  const count = geometry.getAttribute("position").count
  if (!geometry.getAttribute("aKind")) geometry.setAttribute("aKind", new Float32BufferAttribute(new Float32Array(count).fill(1), 1))
  if (!geometry.getAttribute("aShade")) geometry.setAttribute("aShade", new Float32BufferAttribute(new Float32Array(count).fill(1), 1))
  return geometry
}
const MM = 104
const toMm = (geometry: BufferGeometry) => finish(geometry.clone().scale(MM, MM, MM))
const SHAFT_MM = toMm(SHAFT)
const FLANGE_MM = toMm(FLANGE)
const SHAFT_EDGES = finish(new EdgesGeometry(SHAFT_MM, 28))
const FLANGE_EDGES = finish(new EdgesGeometry(FLANGE_MM, 28))

const CHAMFER = toMm(new TorusGeometry(0.037, 0.0065, 10, 40))

const BOLTS = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2 + Math.PI / 6)

interface Finish {
  readonly metal: MaterialKit["steel"]
  readonly edge: MaterialKit["steel"]
}

function Shaft({ kit, metal, edge }: Finish & { readonly kit: MaterialKit }) {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh geometry={SHAFT_MM} material={metal} scale={1 / MM} />
      <lineSegments geometry={SHAFT_EDGES} material={edge} scale={1 / MM} />
      <mesh position={[0.108, -0.15, 0]}>
        <boxGeometry args={[0.016, 0.15, 0.034]} />
        <primitive object={kit.graphite} attach="material" />
      </mesh>
    </group>
  )
}

function Flange({ kit, metal, edge }: Finish & { readonly kit: MaterialKit }) {
  return (
    <group position={[0, -0.06, 0]}>
      <mesh geometry={FLANGE_MM} material={metal} scale={1 / MM} />
      <lineSegments geometry={FLANGE_EDGES} material={edge} scale={1 / MM} />
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.109, 0.109, 0.01, 48]} />
        <primitive object={kit.graphite} attach="material" />
      </mesh>
      {[0.29, 0.355].map((r) => (
        <mesh key={r} position={[0, 0.0505, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.0016, 6, 160]} />
          <primitive object={kit.graphite} attach="material" />
        </mesh>
      ))}
      {BOLTS.map((angle) => (
        <group key={angle} position={[Math.cos(angle) * 0.32, 0, Math.sin(angle) * 0.32]}>
          <mesh position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.112, 32]} />
            <primitive object={kit.graphite} attach="material" />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={CHAMFER} material={metal} scale={1 / MM} />
        </group>
      ))}
    </group>
  )
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const out = (x: number) => 1 - (1 - x) ** 3
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

function local(camera: PerspectiveCamera, px: readonly [number, number], depth: number, target: Vector3): Vector3 {
  const half = depth * Math.tan((camera.fov * Math.PI) / 360)
  const nx = (px[0] / W) * 2 - 1
  const ny = 1 - (px[1] / H) * 2
  return target.set(nx * half * (W / H), ny * half, -depth)
}

export function Showcase({ kit, stockRef }: { readonly kit: MaterialKit; readonly stockRef: React.RefObject<Mesh | null> }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const root = useRef<Group>(null)
  const nodes = useRef<(Group | null)[]>([])
  const factorNodes = useRef<(Group | null)[]>([])
  const tone = useMemo(() => ({ dim: kit.tone.dim, glow: kit.tone.glow, fresh: { value: 0 }, trace: { value: 0 } }), [kit])
  const metal = useMemo(() => metalMaterial(tone, MM), [tone])
  const edge = useMemo(() => edgeMaterial(tone), [tone])
  const temp = useMemo(() => ({ a: new Vector3(), b: new Vector3(), c: new Vector3(), q: new Quaternion(), e: new Euler(), inv: new Quaternion() }), [])

  useLayoutEffect(() => {
    root.current?.traverse((node) => node.layers.set(SHOWCASE_LAYER))
  })

  useFrame((state) => {
    const group = root.current
    if (!group) return
    const v = director.now.values
    group.visible = v.show > 0.001
    if (!group.visible) return
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    const t = state.clock.elapsedTime
    SLOTS.forEach((slot, i) => {
      const node = nodes.current[i]
      if (!node) return
      const rest = local(camera, slot.at, slot.depth, temp.a)
      let scale = slot.size
      if (i === 0) {
        const p = inOut(clamp(v.show / 0.85))
        const start = temp.b
        if (stockRef.current) stockRef.current.getWorldPosition(start)
        else start.set(0, 1.1, 0)
        temp.inv.copy(camera.quaternion).invert()
        start.sub(camera.position).applyQuaternion(temp.inv)
        node.position.lerpVectors(start, rest, p)
        node.position.y += Math.sin(p * Math.PI) * 0.35
        scale = 0.52 + (slot.size - 0.52) * p
        temp.e.set(slot.tilt, slot.turn + t * 0.22, 0)
        temp.q.setFromEuler(temp.e)
        node.quaternion.slerpQuaternions(temp.inv, temp.q, p)
      } else {
        const p = out(clamp((v.show - 0.22 - slot.order * 0.08) / 0.4))
        node.position.copy(rest)
        node.position.x += (rest.x > 0 ? 1 : -1) * (1 - p) * 0.9
        node.position.y += (1 - p) * -0.15
        scale = slot.size * (0.4 + 0.6 * p)
        if (p < 0.01) scale = 0
        temp.e.set(slot.tilt, slot.turn + (1 - p) * (rest.x > 0 ? 2.4 : -2.4) + t * 0.16 * (i % 2 ? 1 : -1), 0)
        node.quaternion.setFromEuler(temp.e)
      }
      if (v.dissolve > 0.001) {
        const d = inOut(clamp((v.dissolve - slot.order * 0.08) / 0.72))
        const goal = local(camera, slot.goal, slot.depth, temp.c)
        node.position.lerp(goal, d)
        scale *= 1 - d
        temp.e.set(0, d * 2.4, 0)
        node.quaternion.multiply(temp.q.setFromEuler(temp.e))
      }
      node.scale.setScalar(Math.max(scale, 1e-4))
      node.visible = scale > 0.002
    })
    dockState.value = inOut(clamp(lin(v.dock) / 0.7))
    FACTORS.forEach((factor, i) => {
      const node = factorNodes.current[i]
      if (!node) return
      const d = inOut(clamp((v.dissolve - 0.3 - i * 0.08) / 0.54))
      node.visible = d > 0.002
      if (!node.visible) return
      const dock = inOut(clamp((lin(v.dock) - i * 0.06) / 0.88))
      const sink = inOut(clamp((lin(v.sink) - i * 0.08) / 0.84))
      local(camera, factor.at, factor.depth, node.position)
      node.position.y += (1 - d) * -0.12
      if (dock > 0) node.position.lerp(local(camera, DOCK[i]!, factor.depth, temp.b), dock)
      if (sink > 0) node.position.lerp(local(camera, HUB, factor.depth, temp.c), sink)
      temp.e.set(factor.tilt, factor.turn + (1 - d) * -1.4 + Math.sin(t * 0.3 + i * 1.7) * factor.sway + sink * 2.2, 0)
      node.quaternion.setFromEuler(temp.e)
      const size = factor.size + (DOCK_SIZE - factor.size) * dock
      node.scale.setScalar(Math.max(size * (0.6 + 0.4 * d) * d * (1 - sink), 1e-4))
      node.visible = node.visible && sink < 0.995
    })
  })

  return (
    <group ref={root}>
      {SLOTS.map((slot, i) => (
        <group key={slot.code} ref={(node) => { nodes.current[i] = node }}>
          {slot.kind === "plate" && <PartModel geometry={geometryOf(slot.code)} kit={kit} size={1} lift={-0.08} />}
          {slot.kind === "shaft" && <Shaft kit={kit} metal={metal} edge={edge} />}
          {slot.kind === "flange" && <Flange kit={kit} metal={metal} edge={edge} />}
        </group>
      ))}
      {FACTORS.map((factor, i) => (
        <group key={factor.kind} ref={(node) => { factorNodes.current[i] = node }} visible={false}>
          {factor.kind === "geometry" && <GeometryModel kit={kit} />}
          {factor.kind === "docs" && <DocsModel kit={kit} />}
          {factor.kind === "machine" && <MachineModel kit={kit} />}
        </group>
      ))}
    </group>
  )
}
