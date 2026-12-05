"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "collet.attention.dismissed"
const KEEP = 50

function readDismissed(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : []
  } catch {
    return []
  }
}

function writeDismissed(list: readonly string[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-KEEP)))
    return true
  } catch {
    return false
  }
}

export function useDismissed(signature: string): readonly [boolean | null, () => void] {
  const [dismissed, setDismissed] = useState<boolean | null>(null)
  useEffect(() => setDismissed(readDismissed().includes(signature)), [signature])
  const dismiss = useCallback(() => {
    setDismissed(true)
    writeDismissed([...readDismissed().filter((item) => item !== signature), signature])
  }, [signature])
  return [dismissed, dismiss]
}
