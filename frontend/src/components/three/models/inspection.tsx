"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
import { Block, Rod, Screen } from "./primitives"

export interface InspectionProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const LEGS: readonly (readonly [number, number])[] = [
  [-0.66, -0.46],
  [0.66, -0.46],
  [-0.66, 0.46],
  [0.66, 0.46],
]

function Stand({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      {LEGS.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Block size={[0.09, 0.62, 0.09]} at={[x, 0.37, z]} material={kit.paint} radius={0.012} />
          <Rod radius={0.05} length={0.03} at={[x, 0.03, z]} material={kit.oxide} />
        </group>
      ))}
      <Block size={[1.42, 0.08, 1.02]} at={[0, 0.66, 0]} material={kit.trim} radius={0.014} />
      <Block size={[1.3, 0.05, 0.9]} at={[0, 0.2, 0]} material={kit.trim} radius={0.01} />
      <Block size={[0.5, 0.3, 0.4]} at={[-0.3, 0.38, 0]} material={kit.graphite} radius={0.02} />
      <Block
        size={[0.46, 0.012, 0.004]}
        at={[-0.3, 0.44, 0.202]}
        material={kit.lamp}
        radius={0.001}
      />
    </group>
  )
}

function Monitor({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position={[1.0, 1.05, 0.3]} rotation={[0, -0.5, 0]}>
      <Rod radius={0.022} length={0.5} at={[0, -0.2, -0.03]} material={kit.chrome} />
      <Rod radius={0.09} length={0.02} at={[0, -0.45, -0.03]} material={kit.oxide} />
      <Block size={[0.48, 0.32, 0.03]} at={[0, 0.12, 0]} material={kit.graphite} radius={0.012} />
      <Screen size={[0.43, 0.27]} at={[0, 0.125, 0.018]} material={kit.screen} />
      <Block size={[0.26, 0.03, 0.14]} at={[0, -0.43, 0.2]} material={kit.oxide} radius={0.008} />
      <Rod radius={0.012} length={0.07} at={[0.06, -0.38, 0.2]} material={kit.rubber} />
    </group>
  )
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
      <ContactShadow size={[1.6, 1.2]} soft={0.6} />
      <Stand kit={kit} />
      <Block size={[1.6, 0.2, 1.2]} at={[0, 0.8, 0]} material={kit.cast} radius={0.012} />
      <Block size={[1.5, 0.004, 1.1]} at={[0, 0.902, 0]} material={kit.oxide} radius={0} />
      {[-0.72, 0.72].map((x) => (
        <Block
          key={x}
          size={[0.07, 0.03, 1.16]}
          at={[x, 0.915, 0]}
          material={kit.ground}
          radius={0.004}
        />
      ))}
      <Block size={[0.5, 0.085, 0.3]} at={[0, 0.9475, 0]} material={kit.aluminum} radius={0.003} />
      <group ref={bridge}>
        {[-0.72, 0.72].map((x) => (
          <group key={x}>
            <Block size={[0.1, 0.84, 0.16]} at={[x, 1.35, 0]} material={kit.paint} radius={0.02} />
            <Block size={[0.13, 0.05, 0.26]} at={[x, 0.955, 0]} material={kit.trim} radius={0.01} />
          </group>
        ))}
        <Block size={[1.6, 0.14, 0.16]} at={[0, 1.8, 0]} material={kit.paint} radius={0.025} />
        <Block
          size={[1.4, 0.02, 0.012]}
          at={[0, 1.8, 0.086]}
          material={kit.ground}
          radius={0.002}
        />
        <Block
          size={[1.3, 0.04, 0.05]}
          at={[0, 1.9, -0.02]}
          material={kit.bellows}
          radius={0.004}
        />
        <group ref={carriage}>
          <Block size={[0.22, 0.3, 0.24]} at={[0, 1.82, 0.05]} material={kit.trim} radius={0.025} />
          <Block
            size={[0.16, 0.012, 0.005]}
            at={[0, 1.76, 0.172]}
            material={kit.lamp}
            radius={0.001}
          />
          <Block size={[0.09, 0.5, 0.09]} at={[0, 2.2, 0.05]} material={kit.paint} radius={0.012} />
          <group ref={quill} position={[0, 1.55, 0.05]}>
            <Block size={[0.06, 0.5, 0.06]} material={kit.ground} radius={0.006} />
            <Rod radius={0.028} length={0.07} at={[0, -0.28, 0]} material={kit.oxide} />
            <Rod
              radius={0.018}
              top={0.026}
              length={0.04}
              at={[0, -0.33, 0]}
              material={kit.chrome}
            />
            <Rod
              radius={0.003}
              length={0.09}
              at={[0, -0.39, 0]}
              material={kit.chrome}
              segments={8}
            />
            <mesh position={[0, -0.44, 0]} material={kit.stop} dispose={null}>
              <sphereGeometry args={[0.012, 16, 16]} />
            </mesh>
          </group>
        </group>
      </group>
      <Monitor kit={kit} />
    </group>
  )
}
