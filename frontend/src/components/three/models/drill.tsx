"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
import { approach } from "./axes"
import { Console, StackLight } from "./mill"
import { Block, Rod } from "./primitives"

export interface DrillProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const HOLES = [-0.18, -0.06, 0.06, 0.18]

function Head({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[0.36, 0.42, 0.66]} at={[0, 0, -0.18]} material={kit.paint} radius={0.035} />
      <Block size={[0.3, 0.1, 0.5]} at={[0, 0.25, -0.16]} material={kit.trim} radius={0.03} />
      <Block size={[0.26, 0.2, 0.012]} at={[0, 0.03, 0.152]} material={kit.trim} radius={0.004} />
      <Block size={[0.18, 0.01, 0.005]} at={[0, -0.03, 0.16]} material={kit.lamp} radius={0.001} />
      <Rod radius={0.11} length={0.28} at={[0, 0.42, -0.3]} material={kit.ribbed} />
      <Rod radius={0.09} length={0.03} at={[0, 0.575, -0.3]} material={kit.oxide} />
      <Rod radius={0.06} length={0.16} at={[0, -0.27, 0.02]} material={kit.ground} />
      <Rod radius={0.066} length={0.012} at={[0, -0.2, 0.02]} material={kit.light} />
      <Rod radius={0.04} top={0.05} length={0.07} at={[0, -0.37, 0.02]} material={kit.knurl} />
      <Rod radius={0.018} top={0.034} length={0.03} at={[0, -0.415, 0.02]} material={kit.oxide} />
      <Rod radius={0.012} top={0.012} length={0.14} at={[0, -0.47, 0.02]} material={kit.tool} />
      <Rod radius={0.003} top={0.012} length={0.02} at={[0, -0.55, 0.02]} material={kit.tool} />
      <group position={[0.14, -0.22, 0.1]} rotation={[0.2, 0, 0.6]}>
        <Rod radius={0.01} length={0.16} material={kit.ribbed} segments={12} />
        <Rod
          radius={0.005}
          top={0.01}
          length={0.04}
          at={[0, -0.1, 0]}
          material={kit.brass}
          segments={12}
        />
      </group>
    </group>
  )
}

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
      <ContactShadow size={[1.4, 1.2]} soft={0.6} />
      <Block size={[1.22, 0.1, 1.02]} at={[0, 0.07, 0]} material={kit.oxide} radius={0.004} />
      <Block size={[1.25, 0.66, 1.05]} at={[0, 0.45, 0]} material={kit.trim} radius={0.03} />
      <Block size={[0.9, 0.3, 0.012]} at={[0, 0.45, 0.528]} material={kit.paint} radius={0.004} />
      <Rod radius={0.011} length={0.2} at={[0.3, 0.45, 0.55]} material={kit.chrome} />
      <Block size={[1.27, 0.04, 1.07]} at={[0, 0.79, 0]} material={kit.cast} radius={0.01} />
      <Rod radius={0.12} length={1.62} at={[0, 1.6, -0.36]} material={kit.ground} segments={48} />
      <Rod radius={0.16} length={0.1} at={[0, 0.86, -0.36]} material={kit.cast} segments={48} />
      <Block
        size={[0.02, 0.5, 0.08]}
        at={[0.125, 1.4, -0.36]}
        material={kit.oxide}
        radius={0.004}
      />
      <group ref={table}>
        <Block
          size={[0.92, 0.05, 0.52]}
          at={[0, 0.835, 0.05]}
          material={kit.table}
          radius={0.006}
        />
        <Block
          size={[0.56, 0.035, 0.24]}
          at={[0, 0.877, 0.05]}
          material={kit.cast}
          radius={0.006}
        />
        <Block
          size={[0.5, 0.06, 0.2]}
          at={[0, 0.925, 0.05]}
          material={kit.aluminum}
          radius={0.003}
        />
        {[-0.27, 0.27].map((x) => (
          <Block
            key={x}
            size={[0.03, 0.07, 0.24]}
            at={[x, 0.92, 0.05]}
            material={kit.ground}
            radius={0.004}
          />
        ))}
      </group>
      <group ref={head} position={[0, 1.62, 0]}>
        <Head kit={kit} />
      </group>
      <group position={[0.78, 1.25, 0.36]} rotation={[0, -0.5, 0]} scale={0.8}>
        <Rod radius={0.03} length={0.9} at={[0, -0.7, -0.05]} material={kit.paint} />
        <Console kit={kit} />
      </group>
      <group position={[-0.5, 0.81, -0.42]} scale={0.8}>
        <StackLight kit={kit} />
      </group>
    </group>
  )
}
