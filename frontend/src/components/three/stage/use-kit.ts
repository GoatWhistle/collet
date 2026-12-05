"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import { createKit, disposeKit, type MaterialKit } from "../materials/kit"

const EASE = 7

export function useKit(dim = 0, glow = 0): MaterialKit {
  const kit = useMemo(() => createKit(), [])
  useEffect(() => () => disposeKit(kit), [kit])
  useFrame((_, delta) => {
    const step = 1 - Math.exp(-EASE * Math.min(delta, 0.05))
    kit.tone.dim.value += (dim - kit.tone.dim.value) * step
    kit.tone.glow.value += (glow - kit.tone.glow.value) * step
  })
  return kit
}
