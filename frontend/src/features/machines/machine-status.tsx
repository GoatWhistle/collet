"use client"

import { CircleCheckIcon, CirclePauseIcon } from "lucide-react"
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

export function StatusLabel({ available }: { readonly available: boolean }) {
  const { t } = useT()
  const Icon = available ? CircleCheckIcon : CirclePauseIcon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm transition-colors",
        available ? "text-success" : "text-muted-foreground",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {t(available ? "machines.status.available" : "machines.status.unavailable")}
    </span>
  )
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
      <label htmlFor={control} className="cursor-pointer">
        <StatusLabel available={available} />
      </label>
    </div>
  )
}
