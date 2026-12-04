"use client"

import { BoxIcon } from "lucide-react"
import { useT } from "@/lib/i18n"

export function NoWebgl() {
  const { t } = useT()
  return (
    <div className="flex size-full min-h-40 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
      <BoxIcon className="size-8" aria-hidden="true" />
      <p className="max-w-xs">{t("common.state.noWebgl")}</p>
    </div>
  )
}
