"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Block, Rod } from "./primitives"

export interface CartProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const WHEELS: readonly (readonly [number, number])[] = [
  [-0.5, -0.32],
  [0.5, -0.32],
  [-0.5, 0.32],
  [0.5, 0.32],
]

export function Cart({ kit, animate = true, phase = 0 }: CartProps) {
  const body = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (body.current === null) return
    const t = clock.elapsedTime * 0.7 + phase
    body.current.position.x = animate ? Math.sin(t) * 0.25 : 0
  })

  return (
    <group ref={body}>
      {WHEELS.map(([x, z]) => (
        <Rod
          key={`${x}${z}`}
          radius={0.07}
          length={0.05}
          at={[x, 0.07, z]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.rubber}
        />
      ))}
      <Block size={[1.25, 0.06, 0.8]} at={[0, 0.2, 0]} material={kit.graphite} />
      <Block size={[1.25, 0.05, 0.8]} at={[0, 0.62, 0]} material={kit.paint} />
      {WHEELS.map(([x, z]) => (
        <Rod
          key={`post${x}${z}`}
          radius={0.018}
          length={0.46}
          at={[x * 1.15, 0.42, z * 1.15]}
          material={kit.steel}
        />
      ))}
      <Rod
        radius={0.02}
        length={0.65}
        at={[-0.66, 0.95, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.steel}
      />
      {[-0.3, 0.3].map((z) => (
        <Rod key={z} radius={0.02} length={0.45} at={[-0.66, 0.75, z]} material={kit.steel} />
      ))}
      <Block size={[0.9, 0.08, 0.6]} at={[0.05, 0.69, 0]} material={kit.rubber} />
      {[-0.25, 0.05, 0.35].map((x) => (
        <Block key={x} size={[0.22, 0.07, 0.16]} at={[x, 0.765, 0]} material={kit.aluminum} />
      ))}
    </group>
  )
}
