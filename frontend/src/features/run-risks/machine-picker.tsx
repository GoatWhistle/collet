"use client"

import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { LevelIcon } from "./level"
import type { RiskMachine } from "./machines"
import { probabilityText } from "./percent"

export interface MachinePickerProps {
  readonly machines: readonly RiskMachine[]
  readonly focus: string | null
  readonly onSelect: (id: string) => void
}

export function MachinePicker({ machines, focus, onSelect }: MachinePickerProps) {
  const { t, locale } = useT()
  return (
    <ul aria-label={t("risks.machines")} className="flex flex-wrap justify-center gap-2">
      {machines.map((machine) => {
        const active = machine.id === focus
        const percent =
          machine.risk === null ? null : probabilityText(locale, machine.risk.probability)
        return (
          <li key={machine.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(machine.id)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm inset-shadow-bevel transition-[background-color,border-color,color,box-shadow] duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active
                  ? "border-signal/55 bg-signal/10 text-foreground shadow-glow"
                  : "border-line-strong bg-surface-1 text-muted-foreground hover:border-line-loud hover:bg-surface-2 hover:text-foreground",
              )}
            >
              <LevelIcon tone={machine.tone} />
              <span className="font-mono">{machine.id}</span>
              {percent !== null && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {percent.below ? t("risks.below", { value: percent.value }) : percent.value}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
