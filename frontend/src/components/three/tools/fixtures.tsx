"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Block, Rod } from "../models/primitives"

export interface FixtureProps {
  readonly kit: MaterialKit
}

export function Vise({ kit }: FixtureProps) {
  const jaw = useRef<Group>(null)
  const crank = useRef<Group>(null)
  useFrame(({ clock }) => {
    const open = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 0.8)
    if (jaw.current !== null) jaw.current.position.x = 0.1 + open * 0.3
    if (crank.current !== null) crank.current.rotation.x = open * Math.PI * 4
  })
  return (
    <group position-y={-0.35}>
      <Block size={[2.2, 0.22, 0.8]} at={[0, 0.11, 0]} material={kit.paint} />
      <Block size={[2.0, 0.06, 0.5]} at={[0, 0.25, 0]} material={kit.steel} />
      <Block size={[0.3, 0.5, 0.8]} at={[-0.85, 0.47, 0]} material={kit.paint} />
      <Block size={[0.03, 0.3, 0.7]} at={[-0.685, 0.55, 0]} material={kit.steel} />
      <group ref={jaw}>
        <Block size={[0.3, 0.46, 0.8]} at={[0.3, 0.45, 0]} material={kit.paint} />
        <Block size={[0.03, 0.3, 0.7]} at={[0.135, 0.55, 0]} material={kit.steel} />
      </group>
      {[-0.22, 0.22].map((z) => (
        <Block key={z} size={[0.8, 0.1, 0.06]} at={[-0.3, 0.33, z]} material={kit.steel} />
      ))}
      <Block size={[0.5, 0.18, 0.4]} at={[-0.43, 0.47, 0]} material={kit.aluminum} />
      <Rod
        radius={0.05}
        length={0.5}
        at={[1.3, 0.3, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.steel}
      />
      <group ref={crank} position={[1.55, 0.3, 0]}>
        <Rod radius={0.03} length={0.6} rotation={[Math.PI / 2, 0, 0]} material={kit.steel} />
        <Rod
          radius={0.06}
          length={0.14}
          at={[0, 0, 0.3]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.rubber}
        />
      </group>
    </group>
  )
}

const SLOTS = [-0.45, 0, 0.45]

export function ClampPlate({ kit }: FixtureProps) {
  const clamp = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (clamp.current !== null)
      clamp.current.position.y = 0.36 + Math.max(0, Math.sin(clock.elapsedTime)) * 0.06
  })
  return (
    <group position-y={-0.25}>
      <Block size={[2.2, 0.16, 1.5]} at={[0, 0.08, 0]} material={kit.steel} />
      {SLOTS.map((z) => (
        <Block key={z} size={[2.2, 0.012, 0.1]} at={[0, 0.162, z]} material={kit.rubber} />
      ))}
      <Block size={[0.9, 0.14, 0.6]} at={[0, 0.23, 0]} material={kit.aluminum} />
      {[-0.55, 0.55].map((x) => (
        <Block key={x} size={[0.08, 0.2, 0.08]} at={[x, 0.26, -0.38]} material={kit.graphite} />
      ))}
      <group ref={clamp}>
        {[-0.75, 0.75].map((x) => (
          <group key={x}>
            <Block size={[0.5, 0.06, 0.16]} at={[x * 0.85, 0, 0]} material={kit.paint} />
            <Rod radius={0.025} length={0.36} at={[x, -0.1, 0]} material={kit.steel} />
            <Rod
              radius={0.05}
              length={0.05}
              at={[x, 0.06, 0]}
              material={kit.graphite}
              segments={6}
            />
          </group>
        ))}
      </group>
    </group>
  )
}

const PINS: readonly (readonly [number, number])[] = [
  [-0.6, -0.35],
  [0.6, -0.35],
  [0, 0.4],
]

export function RestPlate({ kit }: FixtureProps) {
  return (
    <group position-y={-0.2}>
      <Block size={[2.0, 0.12, 1.3]} at={[0, 0.06, 0]} material={kit.graphite} />
      {PINS.map(([x, z]) => (
        <Rod key={`${x}${z}`} radius={0.07} length={0.18} at={[x, 0.21, z]} material={kit.steel} />
      ))}
      {[-0.4, 0.4].map((x) => (
        <Block key={x} size={[0.12, 0.3, 0.12]} at={[x, 0.27, -0.58]} material={kit.paint} />
      ))}
      <Block size={[1.4, 0.12, 0.9]} at={[0, 0.36, 0]} material={kit.aluminum} />
    </group>
  )
}

export function Tray({ kit }: FixtureProps) {
  return (
    <group position-y={-0.2}>
      <Block size={[2.2, 0.06, 1.3]} at={[0, 0.03, 0]} material={kit.paint} />
      {[-0.62, 0.62].map((z) => (
        <Block key={z} size={[2.2, 0.32, 0.05]} at={[0, 0.19, z]} material={kit.paint} />
      ))}
      {[-1.08, 1.08].map((x) => (
        <Block key={x} size={[0.05, 0.32, 1.3]} at={[x, 0.19, 0]} material={kit.paint} />
      ))}
      <Block size={[2.1, 0.03, 1.2]} at={[0, 0.075, 0]} material={kit.rubber} />
      {[-0.5, 0.45].map((x) => (
        <Block
          key={x}
          size={[0.75, 0.12, 0.5]}
          at={[x, 0.15, 0]}
          rotation={[0, x * 0.3, 0]}
          material={kit.aluminum}
        />
      ))}
    </group>
  )
}
