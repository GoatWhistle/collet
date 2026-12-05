"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Block, Rod } from "../models/primitives"

export interface GaugeProps {
  readonly kit: MaterialKit
}

export function Caliper({ kit }: GaugeProps) {
  const slider = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (slider.current !== null)
      slider.current.position.x = 0.35 + Math.sin(clock.elapsedTime * 0.7) * 0.3
  })
  return (
    <group rotation-x={-0.25}>
      <Block size={[2.6, 0.16, 0.035]} at={[0.2, 0, 0]} material={kit.steel} />
      <Block size={[2.2, 0.01, 0.04]} at={[0.3, 0.04, 0.003]} material={kit.graphite} />
      <Block size={[0.16, 0.7, 0.035]} at={[-1.02, -0.4, 0]} material={kit.steel} />
      <Block size={[0.1, 0.3, 0.035]} at={[-1.02, 0.2, 0]} material={kit.steel} />
      <group ref={slider}>
        <Block size={[0.5, 0.32, 0.08]} at={[-0.9, 0.02, 0.02]} material={kit.steel} />
        <Rod
          radius={0.11}
          length={0.04}
          at={[-0.9, 0.04, 0.08]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.graphite}
        />
        <Block size={[0.12, 0.012, 0.005]} at={[-0.9, 0.06, 0.103]} material={kit.lamp} />
        <Block size={[0.14, 0.6, 0.035]} at={[-1.1, -0.38, 0]} material={kit.steel} />
        <Block size={[0.08, 0.26, 0.035]} at={[-1.1, 0.24, 0]} material={kit.steel} />
      </group>
    </group>
  )
}

export function Micrometer({ kit }: GaugeProps) {
  const thimble = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (thimble.current === null) return
    thimble.current.rotation.x = t * 1.4
    thimble.current.position.x = 0.15 + Math.sin(t * 0.5) * 0.12
  })
  return (
    <group position-x={-0.3}>
      <Block size={[0.16, 0.9, 0.12]} at={[-0.7, -0.05, 0]} material={kit.paint} />
      <Block size={[0.9, 0.16, 0.12]} at={[-0.33, -0.43, 0]} material={kit.paint} />
      <Block size={[0.2, 0.5, 0.12]} at={[0.05, -0.2, 0]} material={kit.paint} />
      <Rod
        radius={0.04}
        length={0.14}
        at={[-0.55, 0.32, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.steel}
      />
      <Rod
        radius={0.04}
        length={0.5}
        at={[-0.15, 0.32, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.steel}
      />
      <Rod
        radius={0.09}
        length={0.55}
        at={[0.4, 0.32, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.aluminum}
      />
      <group ref={thimble} position-y={0.32}>
        <Rod
          radius={0.13}
          length={0.45}
          at={[0.6, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={kit.steel}
        />
        <Rod
          radius={0.1}
          length={0.2}
          at={[0.92, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={kit.graphite}
          segments={12}
        />
      </group>
    </group>
  )
}

export function BoreGauge({ kit }: GaugeProps) {
  const needle = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (needle.current !== null) needle.current.rotation.z = Math.sin(clock.elapsedTime * 1.3) * 0.6
  })
  return (
    <group position-y={-1.25}>
      <Rod radius={0.09} length={0.25} at={[0, 0.12, 0]} material={kit.steel} />
      <Rod
        radius={0.03}
        length={0.18}
        at={[0, 0.12, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.aluminum}
      />
      <Rod radius={0.06} length={1.5} at={[0, 1.0, 0]} material={kit.rubber} />
      <Rod radius={0.07} length={0.3} at={[0, 1.85, 0]} material={kit.steel} />
      <group position={[0, 2.2, 0]}>
        <Rod
          radius={0.3}
          length={0.1}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.steel}
          segments={48}
        />
        <Rod
          radius={0.26}
          length={0.11}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.aluminum}
          segments={48}
        />
        <group ref={needle} position-z={0.06}>
          <Block size={[0.02, 0.22, 0.01]} at={[0, 0.09, 0]} material={kit.lamp} />
        </group>
      </group>
    </group>
  )
}

export function Profilometer({ kit }: GaugeProps) {
  const arm = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (arm.current !== null) arm.current.position.x = Math.sin(clock.elapsedTime * 0.6) * 0.25
  })
  return (
    <group position-y={-0.5}>
      <Block size={[1.8, 0.14, 0.9]} at={[0, 0.07, 0]} material={kit.graphite} />
      <Block size={[0.9, 0.1, 0.5]} at={[0.1, 0.19, 0]} material={kit.aluminum} />
      <Rod radius={0.07} length={1.1} at={[-0.7, 0.69, -0.2]} material={kit.steel} />
      <Block size={[0.5, 0.24, 0.3]} at={[-0.5, 1.0, -0.1]} material={kit.paint} />
      <group ref={arm}>
        <Rod
          radius={0.025}
          length={0.8}
          at={[0.1, 0.98, -0.05]}
          rotation={[0, 0, Math.PI / 2]}
          material={kit.steel}
        />
        <Rod radius={0.008} length={0.7} at={[0.48, 0.62, -0.05]} material={kit.steel} />
        <mesh position={[0.48, 0.26, -0.05]} material={kit.lamp}>
          <sphereGeometry args={[0.02, 12, 12]} />
        </mesh>
      </group>
    </group>
  )
}

export function Lens({ kit }: GaugeProps) {
  return (
    <group position-y={-0.9} rotation-y={0.4}>
      <Rod radius={0.4} length={0.1} at={[0, 0.05, 0]} material={kit.graphite} segments={48} />
      <Rod
        radius={0.03}
        length={1.0}
        at={[0, 0.6, 0]}
        rotation={[0, 0, 0.25]}
        material={kit.steel}
      />
      <Rod
        radius={0.03}
        length={0.8}
        at={[-0.35, 1.3, 0]}
        rotation={[0, 0, -1.0]}
        material={kit.steel}
      />
      <group position={[0.05, 1.55, 0]} rotation={[0, 0, -0.35]}>
        <mesh rotation-x={Math.PI / 2} material={kit.paint}>
          <torusGeometry args={[0.36, 0.06, 16, 48]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position-y={-0.03} material={kit.lamp}>
          <torusGeometry args={[0.36, 0.02, 8, 48]} />
        </mesh>
        <Rod radius={0.32} length={0.015} material={kit.glass} segments={48} />
      </group>
    </group>
  )
}

export function Scraper({ kit }: GaugeProps) {
  return (
    <group rotation-z={0.5} position-y={-0.2}>
      <Rod radius={0.11} length={1.0} top={0.13} at={[0, -0.6, 0]} material={kit.rubber} />
      <Rod radius={0.12} length={0.06} at={[0, -0.08, 0]} material={kit.aluminum} />
      <Rod radius={0.03} length={1.1} at={[0, 0.5, 0]} material={kit.steel} />
      <mesh position={[0.12, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={kit.steel}>
        <torusGeometry args={[0.12, 0.022, 10, 24, Math.PI * 1.1]} />
      </mesh>
    </group>
  )
}
