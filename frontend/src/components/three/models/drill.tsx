"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { approach } from "./axes"
import { Block, Rod } from "./primitives"

export interface DrillProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const HOLES = [-0.18, -0.06, 0.06, 0.18]

export function Drill({ kit, animate = true, phase = 0 }: DrillProps) {
  const head = useRef<Group>(null)
  const table = useRef<Group>(null)
  const motion = useRef({ x: 0, z: 0 })

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime * 0.8 + phase
    const index = Math.floor(t) % HOLES.length
    const local = t - Math.floor(t)
    const plunge = animate ? Math.max(0, Math.sin(local * Math.PI)) * 0.12 : 0
    motion.current.x = approach(motion.current.x, animate ? (HOLES[index] ?? 0) : 0, delta, 8)
    motion.current.z = approach(motion.current.z, plunge, delta, 14)
    if (table.current !== null) table.current.position.x = -motion.current.x
    if (head.current !== null) head.current.position.y = 1.62 - motion.current.z
    const spin = kit.tool.uniforms.uSpin
    if (spin !== undefined) spin.value = animate ? 60 : 0
  })

  return (
    <group>
      <Block size={[1.3, 0.08, 1.1]} at={[0, 0.04, 0]} material={kit.rubber} />
      <Block size={[1.25, 0.72, 1.05]} at={[0, 0.44, 0]} material={kit.paint} />
      <Rod radius={0.11} length={1.6} at={[0, 1.6, -0.36]} material={kit.steel} />
      <group ref={table}>
        <Block size={[0.9, 0.06, 0.5]} at={[0, 0.83, 0.05]} material={kit.steel} />
        <Block size={[0.5, 0.06, 0.2]} at={[0, 0.89, 0.05]} material={kit.aluminum} />
      </group>
      <group ref={head} position={[0, 1.62, 0]}>
        <Block size={[0.34, 0.4, 0.62]} at={[0, 0, -0.18]} material={kit.paint} />
        <Rod radius={0.1} length={0.24} at={[0, 0.32, -0.25]} material={kit.graphite} />
        <Rod radius={0.05} length={0.12} at={[0, -0.26, 0.02]} material={kit.steel} />
        <Rod radius={0.012} length={0.2} at={[0, -0.42, 0.02]} top={0.006} material={kit.tool} />
      </group>
      <group position={[0.75, 1.2, 0.35]} rotation={[0, -0.5, 0]}>
        <Block size={[0.3, 0.4, 0.06]} material={kit.graphite} />
        <Block size={[0.22, 0.16, 0.012]} at={[0, 0.06, 0.035]} material={kit.lamp} />
      </group>
    </group>
  )
}
