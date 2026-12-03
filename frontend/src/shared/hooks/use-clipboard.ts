import { useCallback, useEffect, useRef, useState } from "react"
import { motionMs } from "@/shared/motion"

export type CopyState = "idle" | "copied" | "failed"

export interface Clipboard {
  readonly state: CopyState
  copy(text: string): void
}

export function useClipboard(): Clipboard {
  const [state, setState] = useState<CopyState>("idle")
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = useCallback((text: string) => {
    const settle = (next: CopyState) => {
      setState(next)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setState("idle"), motionMs("--delay-copied"))
    }
    const clipboard = globalThis.navigator?.clipboard
    if (clipboard === undefined) return settle("failed")
    clipboard.writeText(text).then(
      () => settle("copied"),
      () => settle("failed"),
    )
  }, [])
  return { state, copy }
}
