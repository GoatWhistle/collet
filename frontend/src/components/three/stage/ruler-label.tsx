"use client"

import { Html } from "@react-three/drei"
import { type ReactNode, useCallback, useContext, useRef } from "react"
import type { Group } from "three"
import { BoardContext } from "./ruler-board"

export interface RulerLabelProps {
  readonly at: [number, number, number]
  readonly priority: number
  readonly scale: string
  readonly signal?: boolean
  readonly children: ReactNode
}

export function RulerLabel({ at, priority, scale, signal, children }: RulerLabelProps) {
  const board = useContext(BoardContext)
  const anchor = useRef<Group>(null)
  const attach = useCallback(
    (node: HTMLSpanElement | null) => {
      if (node === null || board === null || anchor.current === null) return
      return board.add({ anchor: anchor.current, node, priority, scale })
    },
    [board, priority, scale],
  )
  return (
    <group ref={anchor} position={at}>
      <Html center zIndexRange={[1, 0]} style={{ pointerEvents: "none" }}>
        <span
          ref={attach}
          style={{ opacity: 0 }}
          className={
            signal === true
              ? "ruler-label block text-xs font-medium whitespace-nowrap text-signal-ink tabular-nums transition-opacity duration-150"
              : "ruler-label block text-xs whitespace-nowrap text-muted-foreground tabular-nums transition-opacity duration-150"
          }
        >
          {children}
        </span>
      </Html>
    </group>
  )
}
