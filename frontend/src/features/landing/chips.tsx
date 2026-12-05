"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { type RefObject, useEffect, useMemo } from "react"
import { particleMaterial } from "@/components/three/materials/surfaces"
import { ChipField, type Emitter } from "./chip-field"

export type { Emitter } from "./chip-field"

export function Chips({ emitter }: { readonly emitter: RefObject<Emitter> }) {
  const dpr = useThree((state) => state.viewport.dpr)
  const field = useMemo(() => new ChipField(420), [])
  const material = useMemo(() => particleMaterial(4 * dpr), [dpr])
  useEffect(() => () => field.geometry.dispose(), [field])
  useEffect(() => () => material.dispose(), [material])
  useFrame((_, delta) => field.update(emitter.current, Math.min(delta, 0.05)))
  return <points geometry={field.geometry} material={material} frustumCulled={false} />
}
