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
      className="flex min-h-11 items-center justify-center rounded-md border border-dashed border-line-loud text-muted-foreground transition-colors duration-(--duration-fast) hover:border-signal hover:bg-signal/15 hover:text-signal-ink focus-visible:border-signal focus-visible:bg-signal/15 focus-visible:text-signal-ink dark:hover:bg-signal/10 dark:focus-visible:bg-signal/10"
    >
      <PlusIcon className="size-5" aria-hidden="true" />
    </Link>
  )
}
