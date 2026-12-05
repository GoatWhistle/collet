import { useCallback, useEffect, useState } from "react"

function nextFocus(key: string, focus: number | null, total: number): number | null | undefined {
  if (key === "Escape") return null
  if (key === "ArrowRight") return focus === null ? 0 : Math.min(focus + 1, total - 1)
  if (key === "ArrowLeft" && focus !== null) return Math.max(focus - 1, 0)
  return undefined
}

function useArrowKeys(
  total: number,
  focus: number | null,
  setFocus: (value: number | null) => void,
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, [role=dialog]")
      )
        return
      const next = nextFocus(event.key, focus, total)
      if (next !== undefined) setFocus(next)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [total, focus, setFocus])
}

export function useSelection(total: number, step: number | null, initialMachine: string | null) {
  const [focus, setFocusState] = useState<number | null>(step)
  const [machine, setMachine] = useState<string | null>(initialMachine)
  const setFocus = useCallback((value: number | null) => {
    setFocusState(value)
    if (value !== null) setMachine(null)
  }, [])
  const toggle = useCallback((index: number) => {
    setMachine(null)
    setFocusState((current) => (current === index ? null : index))
  }, [])
  const chooseMachine = useCallback((id: string) => {
    setFocusState(null)
    setMachine((current) => (current === id ? null : id))
  }, [])
  useArrowKeys(total, focus, setFocus)
  return { focus, machine, setFocus, setMachine, toggle, chooseMachine }
}
