"use client"

import { useLayoutEffect } from "react"
import { type MaterialKit, useKit } from "@/components/three"

export function usePartKit(dim: number, glow: number): MaterialKit {
  const kit = useKit(dim, glow)
  useLayoutEffect(() => {
    const brushed = kit.aluminum.uniforms.uBrushed
    if (brushed !== undefined) brushed.value = 0
  }, [kit])
  return kit
}
