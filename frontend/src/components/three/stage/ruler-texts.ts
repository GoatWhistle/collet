import { useThree } from "@react-three/fiber"
import { useEffect } from "react"
import type { LabelBoard, LabelSpec } from "./ruler-board"

const BASE =
  "absolute top-0 left-0 text-xs leading-none whitespace-nowrap tabular-nums transition-opacity duration-150"
const SIGNAL = `${BASE} font-medium text-signal-ink`
const MUTED = `${BASE} text-muted-foreground`

export function useRulerTexts(board: LabelBoard, specs: readonly LabelSpec[]): void {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const parent = gl.domElement.parentElement
    if (parent === null) return
    const layer = document.createElement("div")
    layer.className = "pointer-events-none absolute inset-0 overflow-hidden"
    layer.setAttribute("aria-hidden", "true")
    const detach = specs.map((spec) => {
      const node = document.createElement("span")
      node.className = spec.signal ? SIGNAL : MUTED
      node.style.opacity = "0"
      node.textContent = spec.text
      layer.append(node)
      return board.attach(spec.key, node)
    })
    parent.append(layer)
    return () => {
      for (const off of detach) off()
      layer.remove()
    }
  }, [gl, board, specs])
}
