"use client"

import { useEffect, useState } from "react"

export function useFresh(prefix: string, present: readonly string[], duration = 2600) {
  const [fresh, setFresh] = useState<string | null>(null)
  const shown = fresh !== null && present.includes(fresh)
  useEffect(() => {
    if (!shown || fresh === null) return
    document
      .getElementById(`${prefix}-${fresh}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" })
    const timer = window.setTimeout(() => setFresh(null), duration)
    return () => window.clearTimeout(timer)
  }, [shown, fresh, prefix, duration])
  return [fresh, setFresh] as const
}

export function useStagger(ids: readonly string[], ready: boolean) {
  const [initial, setInitial] = useState<ReadonlySet<string> | null>(null)
  useEffect(() => {
    if (ready && initial === null) setInitial(new Set(ids))
  }, [ready, initial, ids])
  return (id: string, index: number) => (initial === null || initial.has(id) ? index * 0.05 : 0)
}
