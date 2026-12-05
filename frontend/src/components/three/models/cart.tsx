"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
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

const PARTS = [-0.27, 0.03, 0.33]

function Caster({
  kit,
  x,
  z,
}: {
  readonly kit: MaterialKit
  readonly x: number
  readonly z: number
}) {
  return (
    <group position={[x, 0, z]}>
      <Rod
        radius={0.07}
        length={0.045}
        at={[0, 0.07, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.rubber}
      />
      <Rod
        radius={0.03}
        length={0.05}
        at={[0, 0.07, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.chrome}
      />
      {[-0.032, 0.032].map((side) => (
        <Block
          key={side}
          size={[0.05, 0.1, 0.006]}
          at={[0.01, 0.11, side]}
          material={kit.steel}
          radius={0.002}
        />
      ))}
      <Block size={[0.08, 0.012, 0.08]} at={[0.01, 0.166, 0]} material={kit.steel} radius={0.002} />
    </group>
  )
}

export function Cart({ kit, animate = true, phase = 0 }: CartProps) {
  const body = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (body.current === null) return
    const t = clock.elapsedTime * 0.7 + phase
    body.current.position.x = animate ? Math.sin(t) * 0.25 : 0
  })

  return (
    <group ref={body}>
      <ContactShadow size={[1.3, 0.85]} soft={0.4} />
      {WHEELS.map(([x, z]) => (
        <Caster key={`${x}${z}`} kit={kit} x={x} z={z} />
      ))}
      <Block size={[1.25, 0.05, 0.8]} at={[0, 0.2, 0]} material={kit.trim} radius={0.014} />
      <Block size={[1.17, 0.008, 0.72]} at={[0, 0.229, 0]} material={kit.bellows} radius={0.002} />
      <Block size={[1.25, 0.05, 0.8]} at={[0, 0.62, 0]} material={kit.paint} radius={0.014} />
      {WHEELS.map(([x, z]) => (
        <Block
          key={`post${x}${z}`}
          size={[0.035, 0.42, 0.035]}
          at={[x * 1.17, 0.41, z * 1.17]}
          material={kit.ground}
          radius={0.006}
        />
      ))}
      {[-0.3, 0.3].map((z) => (
        <Rod
          key={z}
          radius={0.016}
          length={0.5}
          at={[-0.66, 0.86, z]}
          rotation={[0, 0, 0.12]}
          material={kit.chrome}
        />
      ))}
      <Rod
        radius={0.02}
        length={0.66}
        at={[-0.69, 1.1, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.rubber}
      />
      <Block size={[0.94, 0.09, 0.62]} at={[0.05, 0.69, 0]} material={kit.oxide} radius={0.012} />
      <Block
        size={[0.88, 0.012, 0.56]}
        at={[0.05, 0.736, 0]}
        material={kit.rubber}
        radius={0.002}
      />
      {PARTS.map((x) => (
        <Block
          key={x}
          size={[0.22, 0.07, 0.16]}
          at={[x, 0.777, 0]}
          material={kit.aluminum}
          radius={0.003}
        />
      ))}
      <Block size={[0.24, 0.1, 0.3]} at={[0.3, 0.275, 0.1]} material={kit.oxide} radius={0.01} />
      <Block
        size={[0.3, 0.14, 0.2]}
        at={[-0.2, 0.3, -0.15]}
        material={kit.graphite}
        radius={0.01}
      />
    </group>
  )
}
