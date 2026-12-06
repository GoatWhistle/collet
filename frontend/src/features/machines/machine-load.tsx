"use client"

import { useEffect, useId, useState } from "react"
import { toast } from "sonner"
import { Slider } from "@/components/ui/slider"
import { useSetMachineLoad } from "@/lib/api"
import { errorKey, formatNumber, useT } from "@/lib/i18n"

export function MachineLoad({ id, load }: { readonly id: string; readonly load: number }) {
  const { t, locale } = useT()
  const label = useId()
  const save = useSetMachineLoad()
  const [value, setValue] = useState(load)
  useEffect(() => setValue(load), [load])
  const commit = (next: number) =>
    save.mutate(
      { id, load: next },
      {
        onSuccess: () => toast.success(t("machines.load.saved", { id, value: next })),
        onError: (error) => {
          setValue(load)
          toast.error(t(errorKey(error)))
        },
      },
    )
  return (
    <div className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span id={label} className="text-sm text-muted-foreground">
          {t("machines.load.title")}
        </span>
        <span className="text-lg font-medium tabular-nums">
          {formatNumber(locale, value, 0)}
          <span className="ml-1 text-xs font-normal text-muted-foreground">%</span>
        </span>
      </div>
      <Slider
        value={[value]}
        min={0}
        max={100}
        step={5}
        aria-labelledby={label}
        onValueChange={(next) => setValue(next[0] ?? value)}
        onValueCommit={(next) => commit(next[0] ?? value)}
      />
    </div>
  )
}
