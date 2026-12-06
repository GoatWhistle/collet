"use client"

import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface ConditionRowProps {
  readonly id: string
  readonly model: string | undefined
  readonly available: boolean
  readonly load: number
  readonly onAvailable: (value: boolean) => void
  readonly onLoad: (value: number) => void
}

export function ConditionRow({
  id,
  model,
  available,
  load,
  onAvailable,
  onLoad,
}: ConditionRowProps) {
  const { t, locale } = useT()
  return (
    <li className="grid gap-2 rounded-md px-3 py-2.5 transition-colors duration-(--duration-fast) hover:bg-surface-3/70">
      <label htmlFor={`available-${id}`} className="flex min-h-8 cursor-pointer items-center gap-3">
        <span className="text-sm font-medium">{id}</span>
        <span className="truncate text-sm text-muted-foreground">{model}</span>
        <Switch
          id={`available-${id}`}
          className="ml-auto"
          checked={available}
          onCheckedChange={onAvailable}
        />
      </label>
      <div className={cn("flex items-center gap-3", !available && "opacity-50")}>
        <Slider
          value={[load]}
          min={0}
          max={100}
          step={5}
          disabled={!available}
          aria-label={t("run.conditions.loadLabel", { machine: id })}
          onValueChange={(value) => onLoad(value[0] ?? load)}
          className="flex-1"
        />
        <span className="w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
          {t("run.conditions.load", { value: formatNumber(locale, load, 0) })}
        </span>
      </div>
    </li>
  )
}
