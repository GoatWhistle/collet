"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Block, Rod } from "./primitives"

export interface InspectionProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

export function Inspection({ kit, animate = true, phase = 0 }: InspectionProps) {
  const bridge = useRef<Group>(null)
  const carriage = useRef<Group>(null)
  const quill = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime * 0.6 + phase : 0
    if (bridge.current !== null) bridge.current.position.z = Math.sin(t) * 0.28
    if (carriage.current !== null) carriage.current.position.x = Math.sin(t * 1.7 + 0.6) * 0.35
    if (quill.current !== null)
      quill.current.position.y = 1.55 - Math.max(0, Math.sin(t * 2.3)) * 0.12
  })

  return (
    <group>
      <Block size={[1.5, 0.7, 1.1]} at={[0, 0.35, 0]} material={kit.paint} />
      <Block size={[1.6, 0.2, 1.2]} at={[0, 0.8, 0]} material={kit.graphite} />
      <Block size={[0.5, 0.09, 0.3]} at={[0, 0.945, 0]} material={kit.aluminum} />
      <group ref={bridge}>
        {[-0.72, 0.72].map((x) => (
          <Block key={x} size={[0.08, 0.86, 0.12]} at={[x, 1.33, 0]} material={kit.paint} />
        ))}
        <Block size={[1.58, 0.12, 0.14]} at={[0, 1.8, 0]} material={kit.paint} />
        <group ref={carriage}>
          <Block size={[0.2, 0.22, 0.22]} at={[0, 1.8, 0.04]} material={kit.graphite} />
          <group ref={quill} position={[0, 1.55, 0.04]}>
            <Block size={[0.06, 0.5, 0.06]} material={kit.steel} />
            <Rod radius={0.004} length={0.1} at={[0, -0.3, 0]} material={kit.steel} />
            <mesh position={[0, -0.36, 0]} material={kit.lamp}>
              <sphereGeometry args={[0.018, 16, 16]} />
            </mesh>
          </group>
        </group>
      </group>
      <group position={[0.95, 1.05, 0.25]} rotation={[0, -0.5, 0]}>
        <Rod radius={0.02} length={0.4} at={[0, -0.2, 0]} material={kit.steel} />
        <Block size={[0.44, 0.3, 0.03]} at={[0, 0.12, 0]} material={kit.graphite} />
        <Block size={[0.38, 0.24, 0.01]} at={[0, 0.12, 0.02]} material={kit.lamp} />
      </group>
    </group>
  )
}
