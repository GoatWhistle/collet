"use client"

import { useSearchParams } from "next/navigation"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useRun } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { Pipeline } from "../pipeline/pipeline"
import { AgentsSheet } from "./agents-sheet"
import { AttentionBar } from "./attention-bar"
import { ChatFloat } from "./chat-float"
import { DocumentsSheet } from "./documents-sheet"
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
  useDocumentTitle(
    null,
    run.data === undefined ? undefined : t("run.title", { part: run.data.task.part_id }),
  )
  if (run.isError)
    return <ErrorState error={run.error} onRetry={() => run.refetch()} className="flex-1" />
  if (run.data === undefined) return <Loading />
  const report = run.data
  const location = readLocation(new URLSearchParams(params.toString()), report)
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-[calc(100svh-3.5rem)] lg:flex-none">
      <RunHeader
        report={report}
        actions={
          <>
            <AgentsSheet report={report} initialOpen={location.agents} />
            <DocumentsSheet
              report={report}
              initialTab={location.document}
              initialOperation={location.operation}
            />
          </>
        }
      />
      <AttentionBar report={report} />
      <div className="relative mt-3 flex min-h-0 flex-1 flex-col border-t border-line">
        <Pipeline
          key={report.run_id}
          report={report}
          initialStep={location.step}
          initialMachine={location.machine}
        />
      </div>
      <ChatFloat report={report} />
    </div>
  )
}
