import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "@/components/three/materials/kit"
import { surfaceMaterial } from "@/components/three/materials/surfaces"
import { Mill } from "@/components/three/models/mill/mill"
import { StackLight } from "@/components/three/models/mill/pendant"
import { Block, Rod } from "@/components/three/models/primitives"
import { PartModel } from "@/components/three/part/part-model"
import { useKit } from "@/components/three/stage/use-kit"
import { geometryOf } from "./catalog"

type Vec = readonly [number, number, number]
type Paint = MaterialKit["paint"]

const TOP = -0.42
const HAIR = 0.0055

function Ring({ material, radius, y, tube = 0.006 }: { readonly material: Paint; readonly radius: number; readonly y: number; readonly tube?: number }) {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={material}>
      <torusGeometry args={[radius, tube, 10, 120]} />
    </mesh>
  )
}

export const dockState = { value: 0 }

function DockHide({ children }: { readonly children: React.ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    const k = 1 - dockState.value
    if (ref.current) {
      ref.current.visible = k > 0.01
      ref.current.scale.setScalar(Math.max(k, 1e-4))
    }
  })
  return <group ref={ref}>{children}</group>
}

export function Plinth({ kit }: { readonly kit: MaterialKit }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    const k = 1 - dockState.value
    if (ref.current) {
      ref.current.visible = k > 0.01
      ref.current.scale.setScalar(Math.max(k, 1e-4))
    }
  })
  return (
    <group ref={ref} position={[0, TOP, 0]}>
      <group position={[0, -TOP, 0]}>
      <Rod radius={0.62} length={0.07} at={[0, TOP - 0.035, 0]} material={kit.graphite} segments={96} bevel={0.012} />
      <Rod radius={0.665} length={0.045} at={[0, TOP - 0.092, 0]} material={kit.paint} segments={96} bevel={0.01} />
      <Ring material={kit.lamp} radius={0.622} y={TOP - 0.006} />
      <Ring material={kit.lamp} radius={0.47} y={TOP + 0.001} tube={0.0028} />
      </group>
    </group>
  )
}

function Cone({ material, at, rotation, size = 0.016 }: { readonly material: Paint; readonly at: Vec; readonly rotation: Vec; readonly size?: number }) {
  return (
    <mesh position={[...at]} rotation={[...rotation]} material={material}>
      <coneGeometry args={[size, size * 3.4, 16]} />
    </mesh>
  )
}

const P = { x: 0.92, z: 0.6, y: 0.142, base: -0.17 }
const GAP = 0.13

function Dimensions({ kit }: { readonly kit: MaterialKit }) {
  const y = P.base + 0.002
  const front = P.z / 2 + GAP
  const side = P.x / 2 + GAP
  const m = kit.lamp
  return (
    <group>
      <Block size={[P.x - 0.1, HAIR, HAIR]} at={[0, y, front]} material={m} />
      <Block size={[HAIR, HAIR, GAP + 0.04]} at={[-P.x / 2, y, front - GAP / 2 + 0.02]} material={m} />
      <Block size={[HAIR, HAIR, GAP + 0.04]} at={[P.x / 2, y, front - GAP / 2 + 0.02]} material={m} />
      <Cone material={m} at={[-P.x / 2 + 0.028, y, front]} rotation={[0, 0, Math.PI / 2]} />
      <Cone material={m} at={[P.x / 2 - 0.028, y, front]} rotation={[0, 0, -Math.PI / 2]} />
      <Block size={[HAIR, HAIR, P.z - 0.1]} at={[side, y, 0]} material={m} />
      <Block size={[GAP + 0.04, HAIR, HAIR]} at={[side - GAP / 2 + 0.02, y, -P.z / 2]} material={m} />
      <Block size={[GAP + 0.04, HAIR, HAIR]} at={[side - GAP / 2 + 0.02, y, P.z / 2]} material={m} />
      <Cone material={m} at={[side, y, -P.z / 2 + 0.028]} rotation={[-Math.PI / 2, 0, 0]} />
      <Cone material={m} at={[side, y, P.z / 2 - 0.028]} rotation={[Math.PI / 2, 0, 0]} />
      <Block size={[HAIR, P.y, HAIR]} at={[side, P.base + P.y / 2, front]} material={m} />
      <Block size={[0.05, HAIR, HAIR]} at={[side - 0.025, P.base + P.y, front]} material={m} />
    </group>
  )
}

function Triad({ kit }: { readonly kit: MaterialKit }) {
  const at: Vec = [-P.x / 2 - 0.06, P.base, -P.z / 2 - 0.06]
  const L = 0.17
  return (
    <group position={[...at]}>
      <Rod radius={0.007} length={L} at={[L / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={kit.stop} segments={12} />
      <Cone material={kit.stop} at={[L + 0.02, 0, 0]} rotation={[0, 0, -Math.PI / 2]} size={0.015} />
      <Rod radius={0.007} length={L} at={[0, L / 2, 0]} material={kit.go} segments={12} />
      <Cone material={kit.go} at={[0, L + 0.02, 0]} rotation={[0, 0, 0]} size={0.015} />
      <Rod radius={0.007} length={L} at={[0, 0, L / 2]} rotation={[Math.PI / 2, 0, 0]} material={kit.lamp} segments={12} />
      <Cone material={kit.lamp} at={[0, 0, L + 0.02]} rotation={[Math.PI / 2, 0, 0]} size={0.015} />
      <mesh material={kit.chrome}>
        <sphereGeometry args={[0.018, 20, 14]} />
      </mesh>
    </group>
  )
}

function Footprint({ kit }: { readonly kit: MaterialKit }) {
  const y = TOP + 0.003
  const m = kit.lamp
  return (
    <group>
      <Block size={[P.x, 0.003, 0.006]} at={[0, y, -P.z / 2]} material={m} />
      <Block size={[P.x, 0.003, 0.006]} at={[0, y, P.z / 2]} material={m} />
      <Block size={[0.006, 0.003, P.z]} at={[-P.x / 2, y, 0]} material={m} />
      <Block size={[0.006, 0.003, P.z]} at={[P.x / 2, y, 0]} material={m} />
    </group>
  )
}

export function GeometryModel({ kit }: { readonly kit: MaterialKit }) {
  const hover = useRef<Group>(null)
  const scan = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (hover.current) hover.current.position.y = Math.sin(t * 1.3) * 0.018
    if (scan.current) scan.current.position.x = Math.sin(t * 0.9) * (P.x / 2 + 0.02)
  })
  return (
    <group>
      <Plinth kit={kit} />
      <Footprint kit={kit} />
      <group ref={hover}>
        <PartModel geometry={geometryOf("NP-01")} kit={kit} size={P.x} lift={P.base} />
        <Dimensions kit={kit} />
        <Triad kit={kit} />
        <group ref={scan}>
          <Block size={[HAIR, HAIR, P.z + 0.12]} at={[0, P.base - 0.03, 0]} material={kit.lamp} />
          <Block size={[HAIR, HAIR, P.z + 0.12]} at={[0, P.base + P.y + 0.05, 0]} material={kit.lamp} />
          <Block size={[HAIR, P.y + 0.08, HAIR]} at={[0, P.base + P.y / 2 + 0.01, -(P.z + 0.12) / 2]} material={kit.lamp} />
          <Block size={[HAIR, P.y + 0.08, HAIR]} at={[0, P.base + P.y / 2 + 0.01, (P.z + 0.12) / 2]} material={kit.lamp} />
        </group>
      </group>
    </group>
  )
}

const SHEET = { x: 0.66, z: 0.9, y: 0.008 }
const FAN = [0.16, 0.1, 0.05, 0.015, -0.025]

function Drawing({ kit, paper }: { readonly kit: MaterialKit; readonly paper: Paint }) {
  const ink = kit.graphite
  const cyan = kit.lamp
  const fx = SHEET.x / 2 - 0.035
  const fz = SHEET.z / 2 - 0.035
  const line = (x: number, z: number, w: number, d: number, m: Paint = ink) => <Block size={[w, 0.003, d]} at={[x, 0, z]} material={m} />
  return (
    <group position={[0, SHEET.y / 2 + 0.002, 0]}>
      {line(0, -fz, fx * 2, 0.007)}
      {line(0, fz, fx * 2, 0.007)}
      {line(-fx, 0, 0.007, fz * 2)}
      {line(fx, 0, 0.007, fz * 2)}
      {line(fx - 0.15, fz - 0.16, 0.3, 0.005)}
      {line(fx - 0.15, fz - 0.105, 0.3, 0.005)}
      {line(fx - 0.15, fz - 0.05, 0.3, 0.005)}
      {line(fx - 0.3, fz - 0.08, 0.005, 0.16)}
      {line(fx - 0.2, fz - 0.08, 0.005, 0.16)}
      {line(fx - 0.1, fz - 0.08, 0.005, 0.16)}
      {[0, 1, 2, 3, 4].map((row) => (
        <group key={row}>{line(-fx + 0.12 - (row % 2) * 0.012, fz - 0.24 + row * 0.04, 0.2 - (row % 3) * 0.035, 0.011)}</group>
      ))}
      <group position={[0, 0.001, -0.13]}>
        {line(0, -0.13, 0.42, 0.008, cyan)}
        {line(0, 0.13, 0.42, 0.008, cyan)}
        {line(-0.21, 0, 0.008, 0.26, cyan)}
        {line(0.21, 0, 0.008, 0.26, cyan)}
        {line(-0.02, 0, 0.18, 0.006, cyan)}
        {line(-0.02, -0.055, 0.006, 0.11, cyan)}
        {line(-0.02, 0.055, 0.006, 0.11, cyan)}
        {[-0.14, 0.12].map((x) => (
          <group key={x}>
            <mesh position={[x, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} material={cyan}>
              <torusGeometry args={[0.032, 0.004, 8, 36]} />
            </mesh>
            {line(x, 0.06, 0.1, 0.003, cyan)}
            {line(x, 0.06, 0.003, 0.1, cyan)}
          </group>
        ))}
        {line(0, 0.19, 0.42, 0.004, cyan)}
        {line(-0.21, 0.19, 0.004, 0.04, cyan)}
        {line(0.21, 0.19, 0.004, 0.04, cyan)}
        {line(0.27, 0, 0.004, 0.26, cyan)}
        {line(0.27, -0.13, 0.04, 0.004, cyan)}
        {line(0.27, 0.13, 0.04, 0.004, cyan)}
      </group>
      <group position={[-fx + 0.11, 0.002, fz - 0.07]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={cyan}>
          <torusGeometry args={[0.055, 0.004, 8, 48]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={cyan}>
          <torusGeometry args={[0.04, 0.0025, 8, 48]} />
        </mesh>
      </group>
      <group position={[fx - 0.05, 0.004, -fz + 0.05]}>
        <mesh material={cyan}>
          <cylinderGeometry args={[0.06, 0.06, 0.012, 40]} />
        </mesh>
        <Block size={[0.04, 0.004, 0.012]} at={[-0.014, 0.008, 0.01]} rotation={[0, -0.8, 0]} material={paper} />
        <Block size={[0.075, 0.004, 0.012]} at={[0.015, 0.008, -0.005]} rotation={[0, 0.85, 0]} material={paper} />
      </group>
    </group>
  )
}

function Pen({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position={[0.06, TOP + 0.02, 0.36]} rotation={[0, 0.5, 0]}>
      <Rod radius={0.017} length={0.4} rotation={[0, 0, Math.PI / 2]} material={kit.graphite} segments={24} />
      <Rod radius={0.0175} length={0.05} at={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={kit.chrome} segments={24} />
      <Rod radius={0.019} length={0.012} at={[-0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={kit.lamp} segments={24} />
      <Cone material={kit.chrome} at={[0.225, 0, 0]} rotation={[0, 0, -Math.PI / 2]} size={0.014} />
      <Block size={[0.12, 0.008, 0.008]} at={[-0.13, 0.02, 0]} material={kit.chrome} radius={0.003} />
    </group>
  )
}

export function DocsModel({ kit }: { readonly kit: MaterialKit }) {
  const paper = useMemo(() => surfaceMaterial(kit.tone, "background", { rough: 0.85 }), [kit])
  const lean = 1.12
  return (
    <group>
      <Plinth kit={kit} />
      <Pen kit={kit} />
      <group position={[0, TOP + 0.43, -0.1]} rotation={[lean, 0, 0]}>
        <Block size={[0.78, 0.022, 1.02]} at={[0, -0.016, 0]} material={kit.graphite} radius={0.012} />
        <Block size={[0.24, 0.03, 0.06]} at={[0, 0.006, -0.49]} material={kit.chrome} radius={0.01} />
        <Rod radius={0.012} length={0.2} at={[0, 0.028, -0.47]} rotation={[0, 0, Math.PI / 2]} material={kit.steel} segments={16} />
        {FAN.map((turn, i) => (
          <group key={turn} position={[0, i * 0.004, 0.02]} rotation={[0, turn * 0.35, 0]}>
            <Block size={[SHEET.x, SHEET.y, SHEET.z]} material={paper} radius={0.003} />
            {i === FAN.length - 1 && <Drawing kit={kit} paper={paper} />}
          </group>
        ))}
      </group>
      <Rod radius={0.012} length={0.62} at={[0, TOP + 0.26, -0.42]} rotation={[-0.45, 0, 0]} material={kit.steel} segments={14} />
    </group>
  )
}

const WAVE = Array.from({ length: 28 }, (_, i) => {
  const x = -0.15 + (i / 27) * 0.3
  const y = Math.sin(i * 0.9) * 0.025 + Math.sin(i * 2.3) * 0.012 + (i === 19 ? 0.04 : 0)
  return [x, y] as const
})

function Monitor({ kit }: { readonly kit: MaterialKit }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = 0.3 + Math.sin(clock.elapsedTime * 1.1 + 1) * 0.015
  })
  return (
    <group ref={ref} position={[-0.5, 0.3, 0.18]} rotation={[0, 0.55, 0]}>
      <Block size={[0.38, 0.24, 0.016]} material={kit.graphite} radius={0.012} />
      <Block size={[0.4, 0.26, 0.012]} at={[0, 0, -0.012]} material={kit.graphite} radius={0.014} />
      <group position={[0, -0.005, 0.011]}>
        {WAVE.slice(1).map(([x, y], i) => {
          const [px, py] = WAVE[i]!
          const len = Math.hypot(x - px, y - py)
          return <Block key={x} size={[len, 0.006, 0.004]} at={[(x + px) / 2, (y + py) / 2, 0]} rotation={[0, 0, Math.atan2(y - py, x - px)]} material={kit.lamp} />
        })}
        <Block size={[0.3, 0.003, 0.003]} at={[0, 0.05, 0]} material={kit.warning} />
        <Block size={[0.3, 0.002, 0.003]} at={[0, -0.075, 0]} material={kit.graphite} />
      </group>
      <mesh position={[0.15, 0.09, 0.012]} material={kit.go}>
        <sphereGeometry args={[0.011, 14, 10]} />
      </mesh>
    </group>
  )
}

export function MachineModel({ kit }: { readonly kit: MaterialKit }) {
  const own = useKit(0, 0)
  return (
    <group>
      <Plinth kit={kit} />
      <group scale={0.34} position={[-0.02, TOP, 0.02]}>
        <Mill kit={own} enclosure={false} animate />
      </group>
      <DockHide>
      <group position={[0.46, TOP, -0.26]}>
        <Rod radius={0.009} length={0.86} at={[0, 0.43, 0]} material={kit.steel} segments={16} />
        <Rod radius={0.04} length={0.016} at={[0, 0.008, 0]} material={kit.graphite} segments={24} />
        <group position={[0, 0.86, 0]} scale={0.62}>
          <StackLight kit={own} />
        </group>
      </group>
      </DockHide>
      <DockHide>
        <Monitor kit={kit} />
      </DockHide>
    </group>
  )
}
