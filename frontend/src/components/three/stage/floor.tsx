"use client"

import { useEffect, useMemo } from "react"
import { gridMaterial, shadowMaterial } from "../materials/effects"

export interface FloorProps {
  readonly size?: number
  readonly cell?: number
  readonly y?: number
  readonly origin?: readonly [number, number]
  readonly major?: number
}

export function Floor({ size = 60, cell = 0.5, y = 0, origin, major = 5 }: FloorProps) {
  const material = useMemo(() => gridMaterial(cell, size * 0.42), [cell, size])
  const [ox = 0, oz = 0] = origin ?? []
  useEffect(() => {
    material.uniforms.uOrigin?.value.set(ox, oz)
    if (material.uniforms.uMajor !== undefined) material.uniforms.uMajor.value = major
  }, [material, ox, oz, major])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} material={material} renderOrder={-2}>
      <planeGeometry args={[size, size]} />
    </mesh>
  )
}

export interface ContactShadowProps {
  readonly size: readonly [number, number]
  readonly soft?: number
  readonly strength?: number
  readonly y?: number
}

export function ContactShadow({ size, soft = 0.5, strength = 0.8, y = 0.006 }: ContactShadowProps) {
  const [w, d] = size
  const material = useMemo(
    () => shadowMaterial([w / 2, d / 2], soft, strength),
    [w, d, soft, strength],
  )
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} material={material} renderOrder={-1}>
      <planeGeometry args={[w + soft * 2.4, d + soft * 2.4]} />
    </mesh>
  )
}
