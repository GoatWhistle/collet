"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import { type MachineKind, MILL_TABLE_TOP } from "@/components/three"
import { envelopeMaterial } from "./envelope-shader"

export const ENVELOPE_MM = 1 / 400

const BASE: Record<MachineKind, readonly [number, number]> = {
  mill: [0, MILL_TABLE_TOP],
  mill5: [0, MILL_TABLE_TOP + 0.26],
  lathe: [0.2, 1.0],
  drill: [0, 0.86],
  inspection: [0, 0.99],
  transport: [0.05, 0.67],
}

export interface EnvelopeProps {
  readonly kind: MachineKind
  readonly capacity: readonly number[]
}

export function Envelope({ kind, capacity }: EnvelopeProps) {
  const [cx = 1, cy = 1, cz = 1] = capacity
  const size = useMemo(
    () => [cx * ENVELOPE_MM, cz * ENVELOPE_MM, cy * ENVELOPE_MM] as const,
    [cx, cy, cz],
  )
  const material = useMemo(() => envelopeMaterial(size, 50 * ENVELOPE_MM), [size])
  useEffect(() => () => material.dispose(), [material])
  useFrame((_, delta) => {
    const reveal = material.uniforms.uReveal
    if (reveal !== undefined && reveal.value < 1)
      reveal.value = Math.min(
        1,
        reveal.value + (1.02 - reveal.value) * (1 - Math.exp(-2.4 * Math.min(delta, 0.05))),
      )
  })
  const [x, y] = BASE[kind]
  return (
    <mesh material={material} position={[x, y + size[1] / 2, 0]} scale={[...size]} renderOrder={2}>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}
