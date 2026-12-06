"use client"

import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useRun } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { Pipeline } from "../pipeline/pipeline"
import { AgentsSheet } from "./agents-sheet"
import { AttentionBar } from "./attention-bar"
import { type CardRequest, DocumentsSheet } from "./documents-sheet"
import { GraphSheet } from "./graph-sheet"
import { RunHeader } from "./run-header"
import { readLocation } from "./run-route"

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
  const params = useSearchParams()
  const [request, setRequest] = useState<CardRequest | null>(null)
  useDocumentTitle(
    null,
    run.data === undefined ? undefined : t("run.title", { part: run.data.task.part_id }),
  )
  if (run.isError)
    return <ErrorState error={run.error} onRetry={() => run.refetch()} className="flex-1" />
  if (run.data === undefined) return <Loading />
  const report = run.data
  const location = readLocation(new URLSearchParams(params.toString()), report)
  const openCard = (number: string) =>
    setRequest((previous) => ({
      operation: number,
      tab: report.cards.some((card) => card.number === number) ? "operations" : "control",
      at: (previous?.at ?? 0) + 1,
    }))
  return (
    <div className="flex h-[calc(100dvh-var(--header-height))] min-h-0 flex-none flex-col">
      <RunHeader
        report={report}
        actions={
          <>
            <GraphSheet report={report} initial={location.graph} />
            <AgentsSheet report={report} initialOpen={location.agents} />
            <DocumentsSheet
              report={report}
              initialTab={location.document}
              initialOperation={location.operation}
              request={request}
            />
          </>
        }
      />
      <AttentionBar report={report} />
      <div className="relative mt-3 flex min-h-0 flex-1 flex-col border-t border-line max-md:mt-2">
        <Pipeline
          key={report.run_id}
          report={report}
          initialStep={location.step}
          initialMachine={location.machine}
          onCard={openCard}
        />
      </div>
    </div>
  )
}
