"use client"

import { ArrowRightIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { type RunReport, useRunComparison } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Report = RunReport

function nameOf(report: Report, operationId: string): string {
  return (
    report.steps.find((step) => step.operation_id === operationId)?.name ??
    report.blocked.find((item) => item.operation_id === operationId)?.name ??
    ""
  )
}

export function RunChanges({ report }: { readonly report: Report }) {
  const { t } = useT()
  const base = report.parent_run_id ?? null
  const comparison = useRunComparison(base, report.run_id)
  if (base === null) return null
  if (comparison.isError)
    return <ErrorState error={comparison.error} onRetry={() => comparison.refetch()} />
  if (comparison.data === undefined) return <Skeleton className="h-64 rounded-xl" />
  const data = comparison.data
  const moved = data.steps.filter((step) => step.after !== null && step.before !== null)
  const lost = data.steps.filter((step) => step.after === null)
  const added = data.steps.filter((step) => step.before === null)
  return (
    <div className="mx-auto grid max-w-4xl gap-8">
      <header className="grid gap-2">
        <h2 className="text-headline">{t("changes.title")}</h2>
        <p className="text-muted-foreground">
          {data.availability_changes
            .map(([machine, , now]) =>
              t(now === true ? "changes.machineOn" : "changes.machineOff", {
                machine: String(machine),
              }),
            )
            .join(", ")}
          {data.availability_changes.length === 0 && t("changes.sameConditions")}
        </p>
        <p className="text-lg text-pretty">
          {[
            moved.length > 0 && t("changes.moved", { count: moved.length }),
            lost.length > 0 && t("changes.lost", { count: lost.length }),
            added.length > 0 && t("changes.added", { count: added.length }),
            data.steps.length === 0 && t("changes.none"),
          ]
            .filter((part) => part !== false)
            .join(", ")}
          .
        </p>
      </header>
      {data.steps.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface-1">
          {data.steps.map((step) => (
            <li
              key={step.operation_id}
              className="grid gap-1 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
            >
              <span className="font-mono text-sm text-muted-foreground">{step.operation_id}</span>
              <span className="text-pretty">{nameOf(report, step.operation_id)}</span>
              <span className="flex items-center gap-2 font-mono text-sm">
                <span className="text-muted-foreground">{step.before ?? "—"}</span>
                <ArrowRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                {step.after === null ? (
                  <span className="inline-flex items-center gap-1.5 font-sans text-warning">
                    <TriangleAlertIcon className="size-4" aria-hidden="true" />
                    {t("changes.noMachine")}
                  </span>
                ) : (
                  <span className={cn("rounded-xs bg-signal/15 px-1.5 text-foreground")}>
                    {step.after}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        {t("changes.questions", { before: data.questions_before, after: data.questions_after })}{" "}
        <Link href={`/runs/${base}`} className="text-signal-ink underline-offset-4 hover:underline">
          {t("changes.previous")}
        </Link>
      </p>
    </div>
  )
}
