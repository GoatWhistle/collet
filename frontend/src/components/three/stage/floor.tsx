"use client"

import { useEffect, useMemo } from "react"
import { gridMaterial } from "../materials/surfaces"

export interface FloorProps {
  readonly size?: number
  readonly cell?: number
  readonly pulse?: number
  readonly y?: number
}

export function Floor({ size = 60, cell = 0.5, pulse = 0, y = 0 }: FloorProps) {
  const material = useMemo(() => gridMaterial(cell, size * 0.42, pulse), [cell, size, pulse])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} material={material} renderOrder={-1}>
      <planeGeometry args={[size, size]} />
    </mesh>
  )
}
