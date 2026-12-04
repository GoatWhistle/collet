"use client"

import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { RunMode } from "../use-wizard"

const MODES: readonly RunMode[] = ["auto", "interactive"]

export interface ModeChoiceProps {
  readonly mode: RunMode
  readonly onMode: (mode: RunMode) => void
}

export function ModeChoice({ mode, onMode }: ModeChoiceProps) {
  const { t } = useT()
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-3 text-sm text-muted-foreground">{t("wizard.launch.mode")}</legend>
      {MODES.map((value) => {
        const on = value === mode
        return (
          <label
            key={value}
            className={cn(
              "flex min-h-16 cursor-pointer items-center gap-4 rounded-xl border bg-card/40 px-4 py-3",
              "transition-[border-color,background-color] duration-200 hover:border-foreground/20",
              "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              on && "border-signal/70 bg-signal/5",
            )}
          >
            <input
              type="radio"
              name="wizard-mode"
              value={value}
              checked={on}
              onChange={() => onMode(value)}
              className="sr-only"
            />
            <span
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-200",
                on ? "border-signal" : "border-muted-foreground/50",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full bg-signal transition-transform duration-200",
                  on ? "scale-100" : "scale-0",
                )}
              />
            </span>
            <span className="grid gap-0.5">
              <span className="text-sm font-medium">{t(`wizard.launch.${value}`)}</span>
              <span className="text-xs text-muted-foreground">
                {t(`wizard.launch.${value}Hint`)}
              </span>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
