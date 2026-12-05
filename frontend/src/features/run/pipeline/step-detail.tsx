"use client"

import { TriangleAlertIcon } from "lucide-react"
import type { RunReport } from "@/lib/api"
import { formatNumber, formatSize, useT } from "@/lib/i18n"
import { Rejections } from "./rejections"
import { groupReasons } from "./step-facts"

type Report = RunReport

export function BlockedBody({ operation }: { readonly operation: Report["blocked"][number] }) {
  const { t } = useT()
  return (
    <div className="grid gap-2 text-sm">
      <p className="inline-flex items-center gap-2 text-warning">
        <TriangleAlertIcon className="size-4" aria-hidden="true" />
        {t("run.step.blockedReason")}
      </p>
      <Rejections items={groupReasons(operation.reason.text)} />
    </div>
  )
}

export function BlankBody({ report }: { readonly report: Report }) {
  const { t, locale } = useT()
  const { task, geometry } = report
  const found = geometry.matches.filter((match) => match.status === "matched").length
  return (
    <div className="grid gap-1 text-sm tabular-nums">
      <p>
        {t("run.step.blank", {
          material: task.material,
          pieces: formatNumber(locale, task.batch),
        })}
      </p>
      <p className="text-muted-foreground">
        {t("run.step.sizes", {
          blank: formatSize(locale, task.blank_mm),
          part: formatSize(locale, task.part_mm),
        })}
      </p>
      <p className="text-muted-foreground">
        {t("run.step.matched", {
          found: String(found),
          total: String(geometry.matches.length),
          file: geometry.source_file,
        })}
      </p>
    </div>
  )
}
