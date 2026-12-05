"use client"

import { useMemo } from "react"
import { Ruler } from "@/components/three"
import type { PartProfile } from "@/components/three/part"
import { formatNumber, useT } from "@/lib/i18n"
import type { Footprint, RulerGrid } from "./footprint"
import { rulerLevels, rulerMarks } from "./ruler-marks"

const FLOOR = 0.004

export interface PartRulerProps {
  readonly profile: PartProfile
  readonly foot: Footprint
  readonly grid: RulerGrid
  readonly scale: number
  readonly lift: number
  readonly turned: boolean
  readonly flipped: boolean
  readonly faces: readonly string[] | null
}

export function PartRuler(props: PartRulerProps) {
  const { profile, foot, grid, scale, lift, turned, flipped, faces } = props
  const { t, locale } = useT()
  const marks = useMemo(
    () => rulerMarks(profile, faces, foot.x0, foot.y0),
    [profile, faces, foot.x0, foot.y0],
  )
  const levels = useMemo(() => rulerLevels(profile, faces, foot.z0), [profile, faces, foot.z0])
  const base = lift + (foot.z0 - (profile.base + profile.top) / 2) * scale - FLOOR
  return (
    <group position-y={FLOOR}>
      <group rotation-y={turned ? Math.PI / 2 : 0}>
        <group scale={[flipped && !turned ? -1 : 1, 1, flipped && turned ? -1 : 1]}>
          <group position={[grid.offset[0], 0, grid.offset[1]]}>
            <Ruler
              width={foot.x1 - foot.x0}
              depth={foot.y1 - foot.y0}
              height={foot.z1 - foot.z0}
              base={base}
              gap={grid.cell}
              scale={scale}
              unit={t("common.units.mm")}
              marks={marks}
              levels={levels}
              flipped={flipped}
              format={(value) => formatNumber(locale, value, 1)}
            />
          </group>
        </group>
      </group>
    </group>
  )
}
