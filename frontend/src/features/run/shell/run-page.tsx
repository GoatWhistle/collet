"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { RunAgents } from "@/features/run-agents"
import { RunDocument } from "@/features/run-documents"
import { RunRisks } from "@/features/run-risks"
import { type RunReport, useRun } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { Pipeline } from "../pipeline/pipeline"
import { AttentionBar } from "./attention-bar"
import { ChatFloat } from "./chat-float"
import { RunHeader } from "./run-header"
import { locationQuery, type RunLocation, type RunTabId, readLocation } from "./run-route"
import { RunTabs } from "./run-tabs"

const TABS: readonly RunTabId[] = ["route", "docs", "forecast", "agents"]

function TabBody({
  report,
  location,
  go,
}: {
  readonly report: RunReport
  readonly location: RunLocation
  readonly go: (next: Partial<RunLocation> & { tab: RunTabId }) => void
}) {
  if (location.tab === "route") return null
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-5 pb-28 md:px-6">
      {location.tab === "docs" && (
        <RunDocument
          report={report}
          tab={location.doc}
          operation={location.operation}
          onSelect={(doc, operation) => go({ tab: "docs", doc, operation: operation ?? null })}
        />
      )}
      {location.tab === "forecast" && <RunRisks report={report} />}
      {location.tab === "agents" && <RunAgents report={report} />}
    </div>
  )
}

function stepParam(value: string | null): number | null {
  const number = Number(value)
  return value === null || !Number.isInteger(number) || number < 0 ? null : number
}

function Loading() {
  return (
    <div className="grid flex-1 content-start gap-4 p-6" aria-busy="true">
      <Skeleton className="h-10 w-64 rounded-lg" />
      <Skeleton className="h-[60svh] rounded-xl" />
    </div>
  )
}

export function RunPage({ runId }: { readonly runId: string }) {
  const { t } = useT()
  const run = useRun(runId)
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  useDocumentTitle(
    null,
    run.data === undefined ? undefined : t("run.title", { part: run.data.task.part_id }),
  )
  const location = readLocation(new URLSearchParams(params.toString()))
  const go = (next: Partial<RunLocation> & { tab: RunTabId }) =>
    router.replace(`${pathname}${locationQuery(next)}`, { scroll: false })

  if (run.isError)
    return <ErrorState error={run.error} onRetry={() => run.refetch()} className="flex-1" />
  if (run.data === undefined) return <Loading />
  const report = run.data
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-[calc(100svh-3.5rem)]">
      <RunHeader report={report} />
      <AttentionBar report={report} />
      <div className="mt-2 border-b">
        <RunTabs
          tabs={TABS.map((id) => ({ id, label: t(`run.tabs.${id}`) }))}
          active={location.tab}
          label={t("run.title", { part: report.task.part_id })}
          onChange={(id) => go({ tab: id as RunTabId })}
        />
      </div>
      <div
        role="tabpanel"
        id={`panel-${location.tab}`}
        aria-labelledby={`tab-${location.tab}`}
        className="relative flex min-h-0 flex-1 flex-col"
      >
        {location.tab === "route" && (
          <Pipeline report={report} initialStep={stepParam(params.get("step"))} />
        )}
        <TabBody report={report} location={location} go={go} />
      </div>
      <ChatFloat report={report} />
    </div>
  )
}
