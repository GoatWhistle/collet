"use client"

import { Html } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group, Vector3 } from "three"
import { formatNumber, useT } from "@/lib/i18n"
import type { Picked } from "./hover-pick"
import type { Hovered } from "./use-part-hover"

function useMeasureText(): (picked: Picked) => string {
  const { t, locale } = useT()
  const mm = (value: number) => formatNumber(locale, value, 1)
  return (picked) => {
    if (picked.kind === "hole") return t("run.measure.hole", { diameter: mm(picked.diameter) })
    if (picked.kind === "area")
      return t("run.measure.area", { width: mm(picked.width), depth: mm(picked.depth) })
    return t("run.measure.height", { height: mm(picked.height) })
  }
}

export interface HoverLabelProps {
  readonly hovered: Hovered | null
  readonly point: Vector3
}

export function HoverLabel({ hovered, point }: HoverLabelProps) {
  const text = useMeasureText()
  const anchor = useRef<Group>(null)
  useFrame(() => anchor.current?.position.copy(point))
  if (hovered === null) return null
  return (
    <group ref={anchor} position={point}>
      <Html zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <span className="block translate-x-3 -translate-y-[calc(100%+0.75rem)] rounded-md bg-signal px-2 py-1 text-sm font-medium whitespace-nowrap text-signal-ink tabular-nums shadow-e2">
          {text(hovered.picked)}
        </span>
      </Html>
    </group>
  )
}
