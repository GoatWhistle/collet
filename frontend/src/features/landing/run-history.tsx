"use client"

import { useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useRuns } from "@/lib/api"
import { formatDate, useT } from "@/lib/i18n"
import { type Run, RunRow } from "./run-row"

const SKELETONS = ["a", "b", "c", "d", "e", "f"]
const DAY = 86_400_000

function dayKey(value: string): string {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function groupByDay(runs: readonly Run[]): { key: string; runs: Run[] }[] {
  const groups: { key: string; runs: Run[] }[] = []
  for (const run of runs) {
    const key = dayKey(run.created_at)
    const last = groups.at(-1)
    if (last?.key === key) last.runs.push(run)
    else groups.push({ key, runs: [run] })
  }
  return groups
}

function useDayLabel(): (run: Run) => string {
  const { t, locale } = useT()
  const now = Date.now()
  return (run) => {
    const key = dayKey(run.created_at)
    if (key === dayKey(new Date(now).toISOString())) return t("home.today")
    if (key === dayKey(new Date(now - DAY).toISOString())) return t("home.yesterday")
    return formatDate(locale, run.created_at)
  }
}

export function RunHistory() {
  const { t } = useT()
  const dayLabel = useDayLabel()
  const [limit, setLimit] = useState(12)
  const runs = useRuns(limit)
  if (runs.isError) return <ErrorState error={runs.error} onRetry={() => runs.refetch()} compact />
  if (runs.data === undefined)
    return (
      <div className="grid gap-2" aria-busy="true">
        {SKELETONS.map((key) => (
          <Skeleton key={key} className="h-11 rounded-md" />
        ))}
      </div>
    )
  if (runs.data.runs.length === 0)
    return <p className="px-3 py-6 text-sm text-muted-foreground">{t("home.empty")}</p>
  let index = 0
  return (
    <div className="grid gap-4">
      {groupByDay(runs.data.runs).map((group) => (
        <section key={group.key} className="grid gap-0.5">
          <h2 className="px-3 pb-1 text-sm text-muted-foreground">
            {dayLabel(group.runs[0] as Run)}
          </h2>
          <ul className="grid gap-0.5">
            {group.runs.map((run) => {
              index += 1
              return <RunRow key={run.run_id} run={run} index={index} />
            })}
          </ul>
        </section>
      ))}
      {runs.data.runs.length >= limit && limit < 100 && (
        <Button
          variant="ghost"
          className="h-10 justify-self-start text-muted-foreground"
          onClick={() => setLimit((value) => Math.min(value + 24, 100))}
        >
          {t("home.more")}
        </Button>
      )}
    </div>
  )
}
