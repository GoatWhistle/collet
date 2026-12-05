"use client"

import { GeometryDrawing } from "@/components/drawing"
import { ModelImage } from "@/components/renders"
import type { PartGeometry } from "@/components/three"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { StageMachineInput } from "./wizard-stage"

export interface WizardFlatProps {
  readonly step: number
  readonly geometry: PartGeometry | null
  readonly machines: readonly StageMachineInput[]
  readonly focus: string | null
}

export function WizardFlat({ step, geometry, machines, focus }: WizardFlatProps) {
  const { t } = useT()
  if (step < 2)
    return geometry === null ? null : (
      <div className="absolute inset-0 p-6 md:p-12">
        <GeometryDrawing geometry={geometry} label={t("wizard.part.drawing")} />
      </div>
    )
  return (
    <ul className="absolute inset-0 grid grid-cols-4 content-center gap-2 p-4 md:gap-4 lg:grid-cols-3 lg:p-10">
      {machines.map((machine) => (
        <li
          key={machine.id}
          className={cn(
            "relative aspect-[4/3] transition-[opacity,scale,filter] duration-(--duration-base) ease-out-quint",
            !machine.selected && "opacity-30 grayscale",
            focus === machine.id && "scale-105 opacity-100",
          )}
        >
          <ModelImage name={`machine-${machine.kind}`} />
        </li>
      ))}
    </ul>
  )
}
