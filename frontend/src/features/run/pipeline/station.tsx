"use client"

import type { ThreeEvent } from "@react-three/fiber"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import {
  MACHINE_HEIGHT,
  MachineModel,
  type PartGeometry,
  PartModel,
  useKit,
} from "@/components/three"
import type { StationData } from "./stations"

export type StationState = "idle" | "focus" | "dim"

export interface StationProps {
  readonly station: StationData
  readonly geometry: PartGeometry | null
  readonly state: StationState
  readonly hovered: boolean
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

function approach(current: number, goal: number, delta: number, rate = 6): number {
  return current + (goal - current) * (1 - Math.exp(-rate * Math.min(delta, 0.05)))
}

function float(node: Group | null, focused: boolean, y: number, delta: number): void {
  if (node === null) return
  node.rotation.y += delta * (focused ? 0.5 : 0.25)
  node.position.set(
    approach(node.position.x, focused ? 1.75 : 0, delta, 5),
    approach(node.position.y, y, delta, 5),
    approach(node.position.z, focused ? 1 : 0, delta, 5),
  )
  node.scale.setScalar(approach(node.scale.x, focused ? 1.5 : 1, delta, 5))
}

function dimOf(state: StationState, blocked: boolean): number {
  if (state === "dim") return 0.7
  return blocked ? 0.45 : 0
}

export function Station({ station, geometry, state, hovered, onSelect, onHover }: StationProps) {
  const blocked = station.kind === null
  const lit = state === "focus" || hovered
  const kit = useKit(dimOf(state, blocked), lit ? 0.14 : 0)
  const root = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const hologram = useRef<Group>(null)
  const height = station.kind === null ? 0.9 : MACHINE_HEIGHT[station.kind]

  useFrame(({ clock }, delta) => {
    const base = state === "focus" ? 1.12 : state === "dim" ? 0.94 : 1
    const scale = hovered && state !== "focus" ? base * 1.03 : base
    root.current?.scale.setScalar(approach(root.current.scale.x, scale, delta))
    const pulse = blocked ? 0.85 + Math.sin(clock.elapsedTime * 3) * 0.08 : 0.001
    ring.current?.scale.setScalar(approach(ring.current.scale.x, lit ? 1 : pulse, delta, 8))
    const focused = state === "focus"
    const bob = Math.sin(clock.elapsedTime * 1.3 + station.index) * 0.06
    float(hologram.current, focused, focused ? 1.55 + bob : height + 0.4 + bob, delta)
  })

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(station.index)
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a three.js group, its keyboard equivalent is the step strip
    <group
      position={[...station.position]}
      onClick={select}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHover(station.index)
      }}
      onPointerOut={() => onHover(null)}
    >
      <group ref={root}>
        <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2} material={kit.graphite}>
          <circleGeometry args={[1.55, 64]} />
        </mesh>
        <group ref={ring} scale={0.001}>
          <mesh
            position={[0, 0.02, 0]}
            rotation-x={-Math.PI / 2}
            material={blocked ? kit.warning : kit.lamp}
          >
            <ringGeometry args={[1.5, 1.56, 96]} />
          </mesh>
        </group>
        {station.kind !== null && (
          <MachineModel
            kind={station.kind}
            kit={kit}
            animate={state !== "dim"}
            phase={station.index * 1.7}
          />
        )}
        {geometry !== null && (
          <group ref={hologram} position={[0, height + 0.4, 0]}>
            <PartModel geometry={geometry} kit={kit} size={0.85} faces={station.faces} />
          </group>
        )}
      </group>
    </group>
  )
}
