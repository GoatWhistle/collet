"use client"

import { Floor, SceneCanvas } from "@/components/three"
import { useT } from "@/lib/i18n"
import type { RiskMachine } from "../machines"
import { FocusCamera } from "./focus-camera"
import { RiskFlat } from "./risk-flat"
import { Station } from "./station"

const SPACING = 3.4

export interface RiskSceneProps {
  readonly machines: readonly RiskMachine[]
  readonly focus: string | null
  readonly onSelect: (id: string) => void
  readonly inset?: number
}

export function RiskScene({ machines, focus, onSelect, inset = 0 }: RiskSceneProps) {
  const { t } = useT()
  const offset = ((machines.length - 1) * SPACING) / 2
  const xOf = (index: number) => index * SPACING - offset
  const focusIndex = machines.findIndex((machine) => machine.id === focus)
  const halfWidth = Math.max(offset + 1.9, 2.4)
  return (
    <SceneCanvas
      camera={{ position: [0, 6, halfWidth * 3.2], fov: 36 }}
      fallback={
        <RiskFlat machines={machines} focus={focus} inset={inset} label={t("risks.scene")} />
      }
      label={t("risks.scene")}
      post
    >
      <FocusCamera
        halfWidth={halfWidth}
        focusX={focusIndex === -1 ? null : xOf(focusIndex)}
        inset={inset}
      />
      {machines.map((machine, index) => (
        <Station
          key={machine.id}
          machine={machine}
          x={xOf(index)}
          index={index}
          focused={machine.id === focus}
          dimmed={focus !== null && machine.id !== focus}
          onSelect={onSelect}
        />
      ))}
      <Floor size={40} cell={0.5} />
    </SceneCanvas>
  )
}
