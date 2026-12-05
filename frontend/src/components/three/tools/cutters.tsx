"use client"

import { useEffect, useMemo } from "react"
import type { Material } from "three"
import type { MaterialKit } from "../materials/kit"
import { Rod } from "../models/primitives"
import { type Twist, twistGeometry } from "./twist"

export const TOOL_MM = 1 / 28

export interface CutterProps {
  readonly kit: MaterialKit
  readonly diameter: number
  readonly length: number
}

function Flutes({
  material,
  spec,
  at,
}: {
  readonly material: Material
  readonly spec: Twist
  readonly at: number
}) {
  const geometry = useMemo(() => twistGeometry(spec), [spec])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={material} position-y={at} dispose={null} />
}

function useSpec(spec: Twist): Twist {
  const { radius, length, flutes, depth, turns, lead } = spec
  return useMemo(
    () => ({ radius, length, flutes, depth, turns, lead }),
    [radius, length, flutes, depth, turns, lead],
  )
}

function shankOf(diameter: number): number {
  return Math.max(30, diameter * 3.2) * TOOL_MM
}

export function EndMill({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const flute = length * TOOL_MM
  const shank = shankOf(diameter)
  const spec = useSpec({
    radius,
    length: flute,
    flutes: 3,
    depth: 0.34,
    turns: (flute * Math.tan(0.62)) / radius,
    lead: 0.015,
  })
  return (
    <group position-y={-(shank + flute) / 2}>
      <Rod radius={radius} length={shank} at={[0, shank / 2, 0]} material={kit.ground} />
      <Rod
        radius={radius * 1.015}
        length={shank * 0.05}
        at={[0, shank * 0.55, 0]}
        material={kit.oxide}
      />
      <Rod
        radius={radius * 1.02}
        length={shank * 0.04}
        at={[0, shank * 0.98, 0]}
        material={kit.coated}
      />
      <Flutes material={kit.coated} spec={spec} at={shank} />
    </group>
  )
}

export function TwistDrill({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const flute = length * TOOL_MM
  const shank = shankOf(diameter)
  const spec = useSpec({
    radius,
    length: flute,
    flutes: 2,
    depth: 0.46,
    turns: (flute * Math.tan(0.52)) / radius,
    lead: (radius * 0.6) / flute,
  })
  return (
    <group position-y={-(shank + flute) / 2}>
      <Rod radius={radius} length={shank} at={[0, shank / 2, 0]} material={kit.ground} />
      <Flutes material={kit.coated} spec={spec} at={shank} />
    </group>
  )
}

export function Reamer({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const flute = length * TOOL_MM
  const shank = shankOf(diameter) * 1.15
  const neck = shank * 0.25
  const spec = useSpec({ radius, length: flute, flutes: 6, depth: 0.16, turns: 0.35, lead: 0.06 })
  return (
    <group position-y={-(shank + neck + flute) / 2}>
      <Rod radius={radius * 0.92} length={shank} at={[0, shank / 2, 0]} material={kit.oxide} />
      <Rod
        radius={radius * 0.62}
        length={neck}
        at={[0, shank + neck / 2, 0]}
        material={kit.ground}
      />
      <Flutes material={kit.ground} spec={spec} at={shank + neck} />
    </group>
  )
}

const INSERTS = 6

export function FaceMill({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const body = Math.max(length * 2.6, 22) * TOOL_MM
  const hub = body * 0.9
  const insert = Math.max(length, 6) * TOOL_MM
  return (
    <group position-y={-(hub + body) / 2}>
      <Rod radius={radius * 0.42} length={hub} at={[0, hub / 2, 0]} material={kit.ground} />
      <Rod radius={radius * 0.5} length={hub * 0.08} at={[0, hub * 0.6, 0]} material={kit.oxide} />
      <Rod
        radius={radius * 0.92}
        length={body}
        top={radius * 0.98}
        at={[0, hub + body / 2, 0]}
        material={kit.oxide}
        segments={48}
      />
      <Rod
        radius={radius * 0.3}
        length={body * 0.06}
        at={[0, hub + body, 0]}
        material={kit.graphite}
      />
      {Array.from({ length: INSERTS }, (_, index) => {
        const angle = (index / INSERTS) * Math.PI * 2
        return (
          <group key={angle} rotation-y={angle}>
            <mesh
              position={[radius * 0.9, hub + body - insert * 0.45, 0]}
              rotation={[0.25, 0, 0.12]}
              material={kit.graphite}
            >
              <boxGeometry args={[insert * 0.9, insert, insert * 0.3]} />
            </mesh>
            <mesh
              position={[radius * 0.97, hub + body - insert * 0.4, insert * 0.22]}
              rotation={[0.25, 0, 0.12]}
              material={kit.coated}
            >
              <boxGeometry args={[insert * 0.25, insert * 0.9, insert * 0.06]} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
