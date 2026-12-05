"use client"

import { useEffect, useState } from "react"
import { useSceneMode } from "@/lib/scene-mode"

export function useWebgl(): boolean | null {
  const { flat } = useSceneMode()
  return flat === null ? null : !flat
}

export function useDelayed(active: boolean, delay = 180): boolean {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!active) {
      setShown(false)
      return
    }
    const timer = window.setTimeout(() => setShown(true), delay)
    return () => window.clearTimeout(timer)
  }, [active, delay])
  return shown
}
