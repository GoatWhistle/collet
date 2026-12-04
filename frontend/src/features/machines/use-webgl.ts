"use client"

import { useEffect, useState } from "react"
import { hasWebGL2 } from "@/components/three"

export function useWebgl(): boolean | null {
  const [ready, setReady] = useState<boolean | null>(null)
  useEffect(() => setReady(hasWebGL2()), [])
  return ready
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
