"use client"

import { useMemo } from "react"
import { Ruler } from "@/components/three"
import type { PartProfile } from "@/components/three/part"
import { formatNumber, useT } from "@/lib/i18n"
import { rulerLevels, rulerMarks } from "./ruler-marks"

export interface PartRulerProps {
  readonly profile: PartProfile
  readonly scale: number
  readonly turned: boolean
  readonly flipped: boolean
  readonly faces: readonly string[] | null
}

export function PartRuler({ profile, scale, turned, flipped, faces }: PartRulerProps) {
  const { t, locale } = useT()
  const marks = useMemo(() => rulerMarks(profile, faces), [profile, faces])
  const levels = useMemo(() => rulerLevels(profile, faces), [profile, faces])
  return (
    <group position-y={0.004}>
      <group rotation-y={turned ? Math.PI / 2 : 0}>
        <group scale={[flipped && !turned ? -1 : 1, 1, flipped && turned ? -1 : 1]}>
          <Ruler
            width={profile.bounds[2] - profile.bounds[0]}
            depth={profile.bounds[3] - profile.bounds[1]}
            height={profile.top - profile.base}
            base={0.046}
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
  )
}
