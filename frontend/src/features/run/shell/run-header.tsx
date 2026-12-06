"use client"

import { ArrowLeftIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import type { RunReport } from "@/lib/api"
import { formatDateTime, useT } from "@/lib/i18n"
import { ConditionsDialog } from "./conditions-dialog"

export function RunHeader({
  report,
  actions,
}: {
  readonly report: RunReport
  readonly actions?: ReactNode
}) {
  const { t, locale } = useT()
  return (
    <div className="flex items-center gap-x-4 gap-y-2 px-4 pt-4 max-sm:gap-x-2 max-sm:pt-2 max-sm:pl-1 md:px-6">
      <Link
        href="/"
        aria-label={t("run.back")}
        className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground touch:size-11"
      >
        <ArrowLeftIcon className="size-4" />
      </Link>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <h1 className="flex min-w-0 items-baseline gap-3">
          <span className="text-title whitespace-nowrap">{report.task.part_id}</span>
          <span lang="ru" className="truncate text-muted-foreground max-sm:hidden">
            {report.task.name}
          </span>
        </h1>
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatDateTime(locale, report.created_at)}
        </span>
      </div>
      <div className="flex shrink-0 gap-2 max-sm:gap-1.5">
        {actions}
        <ConditionsDialog report={report} />
      </div>
    </div>
  )
}
