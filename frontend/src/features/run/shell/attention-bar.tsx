"use client"

import { TriangleAlertIcon } from "lucide-react"
import { groupReasons } from "@/features/run-documents"
import type { RunReport } from "@/lib/api"
import { useReasonText, useT } from "@/lib/i18n"
import { DecisionRow } from "./decision-row"
import { operationNumber } from "./operation-numbers"

type Report = RunReport

function waiting(report: Report): string[] {
  const detail = report.checks.find((check) => check.check === "prerequisites")?.detail ?? ""
  const found = [...detail.matchAll(/([A-Z][A-Z0-9]*)_needs_base_from_blocked_/g)]
  return [...new Set(found.map((match) => match[1] ?? ""))].filter((id) => id !== "")
}

function BlockedRow({ report }: { readonly report: Report }) {
  const { t } = useT()
  const why = useReasonText()
  const reasons = [
    ...new Set(
      report.blocked.flatMap((operation) =>
        groupReasons(operation.reason).map((reason) =>
          [
            reason.machines.join(", "),
            reason.detail === "machine_unavailable" && reason.machines.length > 1
              ? t("run.why.unavailableMany")
              : why(reason.detail),
          ]
            .filter((part) => part !== "")
            .join(" — "),
        ),
      ),
    ),
  ]
  const dependents = waiting(report).map((id) => operationNumber(report, id))
  return (
    <div className="flex gap-3">
      <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <p className="text-pretty">
        <span className="font-medium">
          {t("run.attention.blocked", { count: report.blocked.length })}
        </span>{" "}
        <span className="text-muted-foreground">
          {reasons.join("; ")}.
          {dependents.length > 0 &&
            ` ${t("run.attention.waiting", { ids: dependents.join(", ") })}`}
        </span>
      </p>
    </div>
  )
}

export function AttentionBar({ report }: { readonly report: Report }) {
  const { t } = useT()
  const decisions = report.decisions.filter(
    (decision) =>
      decision.chosen === null || (decision.chosen_by === "default" && decision.blocking),
  )
  if (decisions.length === 0 && report.blocked.length === 0) return null
  return (
    <section
      aria-label={t("run.attention.title")}
      className="mx-4 mt-3 grid gap-3 rounded-xl border border-line-strong bg-surface-1 px-4 py-3 md:mx-6"
    >
      {decisions.map((decision) => (
        <DecisionRow key={decision.decision_id} report={report} decision={decision} />
      ))}
      {report.blocked.length > 0 && <BlockedRow report={report} />}
    </section>
  )
}
