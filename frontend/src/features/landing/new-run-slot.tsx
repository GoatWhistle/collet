"use client"

import { PlusIcon } from "lucide-react"
import Link from "next/link"
import { useT } from "@/lib/i18n"

export function NewRunSlot() {
  const { t } = useT()
  return (
    <Link
      href="/runs/new"
      aria-label={t("common.nav.newRun")}
      title={t("common.nav.newRun")}
      className="flex min-h-11 items-center justify-center rounded-md border border-dashed border-line-loud text-muted-foreground transition-colors duration-(--duration-fast) hover:border-signal hover:bg-surface-2 hover:text-signal-ink focus-visible:border-signal focus-visible:text-signal-ink"
    >
      <PlusIcon className="size-5" aria-hidden="true" />
    </Link>
  )
}
