"use client"

import { ArrowLeftIcon, CircleCheckIcon, CircleHelpIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import type { RunReport } from "@/lib/api"
import { formatDateTime, type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { ConditionsDialog } from "./conditions-dialog"

type Report = RunReport
type Tone = "completed" | "awaiting_decision" | "blocked"

const TONE: Record<Tone, { icon: typeof CircleCheckIcon; color: string }> = {
  completed: { icon: CircleCheckIcon, color: "text-success" },
  awaiting_decision: { icon: CircleHelpIcon, color: "text-signal-ink" },
  blocked: { icon: TriangleAlertIcon, color: "text-warning" },
}

function toneOf(report: Report): Tone {
  if (report.status === "awaiting_decision") return "awaiting_decision"
  return report.blocked.length > 0 ? "blocked" : "completed"
}

export function RunHeader({
  report,
  actions,
}: {
  readonly report: Report
  readonly actions?: ReactNode
}) {
  const { t, locale } = useT()
  const tone = toneOf(report)
  const style = TONE[tone]
  const Icon = style.icon
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4 md:px-6">
      <Link
        href="/"
        aria-label={t("run.back")}
        className="grid size-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" />
      </Link>
      <div className="grid min-w-0 gap-0.5">
        <h1 className="flex items-baseline gap-3">
          <span className="text-data text-lg font-medium">{report.task.part_id}</span>
          <span lang="ru" className="truncate text-sm text-muted-foreground">
            {report.task.name}
          </span>
        </h1>
        <span className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className={cn("inline-flex items-center gap-1.5", style.color)}>
            <Icon className="size-3.5" aria-hidden="true" />
            {t(`run.status.${tone}` as MessageKey)}
          </span>
          <span className="tabular-nums">{formatDateTime(locale, report.created_at)}</span>
        </span>
      </div>
      <div className="ml-auto flex gap-2">
        <ConditionsDialog report={report} />
        {actions}
      </div>
    </div>
  )
}
