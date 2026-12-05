"use client"

import { useEffect, useMemo } from "react"
import type { Material } from "three"
import type { MaterialKit } from "../materials/kit"
import { Rod } from "../models/primitives"
import { turnedGeometry } from "../models/shapes"
import { type Twist, twistGeometry } from "./twist"

export const TOOL_MM = 1 / 28

export function shankOf(diameter: number): number {
  return Math.max(30, diameter * 3.2) * TOOL_MM
}

export interface ShankProps {
  readonly kit: MaterialKit
  readonly radius: number
  readonly length: number
  readonly material?: Material
}

export function Shank({ kit, radius: r, length: l, material }: ShankProps) {
  const geometry = turnedGeometry(
    [
      [0, 0],
      [r * 0.84, 0],
      [r, r * 0.16],
      [r, l - r * 0.5],
      [r * 0.93, l - r * 0.38],
      [r * 0.93, l],
      [0, l],
    ],
    48,
    r * 0.06,
  )
  return (
    <group>
      <mesh geometry={geometry} material={material ?? kit.ground} dispose={null} />
      <Rod
        radius={r * 1.004}
        length={l * 0.1}
        at={[0, l * 0.6, 0]}
        material={kit.oxide}
        segments={48}
      />
    </group>
  )
}

export function Flutes({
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

export function useSpec(spec: Twist): Twist {
  const { radius, length, flutes, depth, turns, lead } = spec
  return useMemo(
    () => ({ radius, length, flutes, depth, turns, lead }),
    [radius, length, flutes, depth, turns, lead],
  )
}
