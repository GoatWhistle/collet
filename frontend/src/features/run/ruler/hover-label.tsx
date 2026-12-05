"use client"

import { RulerText } from "@/components/three"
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

export function HoverLabel({ hovered }: { readonly hovered: Hovered | null }) {
  const text = useMeasureText()
  if (hovered === null) return null
  const [x, y, z] = hovered.at
  return (
    <RulerText
      key={hovered.picked.key}
      text={text(hovered.picked)}
      at={[x, y + 0.22, z]}
      signal
      scale="hover"
      flat={false}
      overlay
    />
  )
}
