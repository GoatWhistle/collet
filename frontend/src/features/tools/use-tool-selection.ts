"use client"

import { useCallback, useEffect, useState } from "react"

const PARAM = "id"

function writeParam(id: string | null) {
  const url = new URL(window.location.href)
  if (id === null) url.searchParams.delete(PARAM)
  else url.searchParams.set(PARAM, id)
  window.history.replaceState(window.history.state, "", url)
}

export function linkedTool(): boolean {
  return new URLSearchParams(window.location.search).has(PARAM)
}

export function useToolSelection(): readonly [string | null, (id: string) => void, () => void] {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => setId(new URLSearchParams(window.location.search).get(PARAM)), [])
  const select = useCallback((next: string) => {
    setId(next)
    writeParam(next)
  }, [])
  const forget = useCallback(() => {
    setId(null)
    writeParam(null)
  }, [])
  return [id, select, forget]
}
