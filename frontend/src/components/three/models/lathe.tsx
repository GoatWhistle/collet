"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { approach } from "./axes"
import { Block, Rod } from "./primitives"

export interface LatheProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const SPINDLE_Y = 1.45

export function Lathe({ kit, animate = true, phase = 0 }: LatheProps) {
  const chuck = useRef<Group>(null)
  const turret = useRef<Group>(null)
  const carriage = useRef(0)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phase
    if (chuck.current !== null && animate) chuck.current.rotation.x += delta * 9
    const goal = animate ? 0.15 + (Math.sin(t * 0.45) * 0.5 + 0.5) * 0.7 : 0.4
    carriage.current = approach(carriage.current, goal, delta, 3)
    if (turret.current !== null) {
      turret.current.position.x = carriage.current
      turret.current.position.z = 0.3 - (animate ? Math.max(0, Math.sin(t * 1.3)) * 0.06 : 0)
    }
  })

  return (
    <group>
      <Block size={[2.6, 0.08, 1.4]} at={[0, 0.04, 0]} material={kit.rubber} />
      <Block size={[2.55, 0.95, 1.35]} at={[0, 0.55, 0]} material={kit.paint} />
      <Block
        size={[2.2, 0.12, 0.6]}
        at={[0.1, 1.08, -0.1]}
        rotation={[0.35, 0, 0]}
        material={kit.graphite}
      />
      <Block size={[0.62, 0.9, 0.9]} at={[-0.95, 1.45, -0.1]} material={kit.paint} />
      <group ref={chuck} position={[-0.56, SPINDLE_Y, 0]}>
        <Rod radius={0.2} length={0.16} rotation={[0, 0, Math.PI / 2]} material={kit.steel} />
        {[0, 1, 2].map((jaw) => (
          <group key={jaw} rotation={[(jaw * Math.PI * 2) / 3, 0, 0]}>
            <Block size={[0.12, 0.06, 0.05]} at={[0.08, 0.12, 0]} material={kit.graphite} />
          </group>
        ))}
        <Rod
          radius={0.07}
          length={0.75}
          at={[0.48, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={kit.aluminum}
        />
      </group>
      <Block size={[0.32, 0.44, 0.5]} at={[0.98, 1.36, -0.1]} material={kit.paint} />
      <Rod
        radius={0.04}
        length={0.3}
        at={[0.7, SPINDLE_Y, 0]}
        rotation={[0, 0, Math.PI / 2]}
        top={0.01}
        material={kit.steel}
      />
      <group ref={turret} position={[0.4, SPINDLE_Y - 0.05, 0.3]}>
        <Block size={[0.3, 0.12, 0.3]} at={[0, -0.12, 0.02]} material={kit.graphite} />
        <Rod
          radius={0.16}
          length={0.12}
          rotation={[Math.PI / 2, 0, 0]}
          segments={8}
          material={kit.steel}
        />
        <Block size={[0.03, 0.03, 0.14]} at={[0, 0.05, -0.12]} material={kit.tool} />
      </group>
      <Block size={[2.55, 0.06, 1.35]} at={[0, 2.05, 0]} material={kit.paint} />
      <Block size={[2.55, 1.0, 0.04]} at={[0, 1.55, -0.66]} material={kit.paint} />
      <Block size={[1.3, 0.95, 0.025]} at={[0.25, 1.55, 0.68]} material={kit.glass} />
      <Block size={[0.04, 1.0, 1.3]} at={[1.26, 1.55, 0]} material={kit.glass} />
      <group position={[1.42, 1.5, 0.55]} rotation={[0, -0.6, 0]}>
        <Block size={[0.36, 0.48, 0.07]} material={kit.graphite} />
        <Block size={[0.28, 0.2, 0.012]} at={[0, 0.08, 0.04]} material={kit.lamp} />
      </group>
    </group>
  )
}
