"use client"

import { useCallback, useEffect, useState } from "react"

const PARAM = "id"

export function useToolSelection(): readonly [string | null, (id: string) => void] {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => setId(new URLSearchParams(window.location.search).get(PARAM)), [])
  const select = useCallback((next: string) => {
    setId(next)
    const url = new URL(window.location.href)
    url.searchParams.set(PARAM, next)
    window.history.replaceState(window.history.state, "", url)
  }, [])
  return [id, select]
}
