"use client"

import { useId } from "react"
import { Switch } from "@/components/ui/switch"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface AvailabilityProps {
  readonly id: string
  readonly available: boolean
  readonly onChange: (available: boolean) => void
  readonly className?: string
}

export function Availability({ id, available, onChange, className }: AvailabilityProps) {
  const { t } = useT()
  const control = useId()
  return (
    <div className={cn("flex min-h-11 items-center gap-3", className)}>
      <Switch
        id={control}
        checked={available}
        onCheckedChange={onChange}
        aria-label={t("machines.toggle", { id })}
        className="data-checked:bg-success"
      />
      <label
        htmlFor={control}
        className={cn(
          "cursor-pointer text-sm",
          available ? "text-muted-foreground" : "font-medium text-foreground",
        )}
      >
        {t(available ? "machines.status.available" : "machines.status.unavailable")}
      </label>
    </div>
  )
}
