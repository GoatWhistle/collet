"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { RunChanges } from "@/features/run-changes"
import {
  DOCUMENT_TABS,
  type DocumentTab,
  documentTabLabel,
  documentTabTitle,
  RunDocument,
} from "@/features/run-documents"
import { RunRisks } from "@/features/run-risks"
import { type RunReport, useRun } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { Pipeline } from "../pipeline/pipeline"
import { AttentionBar } from "./attention-bar"
import { ChatAside, ChatSheet, ChatToggle } from "./chat-dock"
import { RunHeader } from "./run-header"
import { type RunTab, RunTabs } from "./run-tabs"

function documentOf(tab: string): DocumentTab | null {
  return DOCUMENT_TABS.find((item) => `card-${item}` === tab) ?? null
}

function TabContent({ report, active }: { readonly report: RunReport; readonly active: string }) {
  const document = documentOf(active)
  if (document !== null) return <RunDocument report={report} tab={document} />
  if (active === "risks") return <RunRisks report={report} />
  if (active === "changes") return <RunChanges report={report} />
  return null
}

function TabBody({ report, active }: { readonly report: RunReport; readonly active: string }) {
  if (active === "route") return null
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-24 md:px-6 lg:pb-10">
      <TabContent report={report} active={active} />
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
  const [chatOpen, setChatOpen] = useState(false)
  useDocumentTitle(
    null,
    run.data === undefined ? undefined : t("run.title", { part: run.data.task.part_id }),
  )
  const tabs: RunTab[] = [
    { id: "route", label: t("run.tabs.route") },
    ...(run.data?.parent_run_id == null ? [] : [{ id: "changes", label: t("changes.tab") }]),
    ...DOCUMENT_TABS.map((tab) => ({
      id: `card-${tab}`,
      label: t(documentTabTitle[tab]),
      short: t(documentTabLabel[tab]),
    })),
    { id: "risks", label: t("risks.title") },
  ]
  const active = tabs.some((tab) => tab.id === params.get("tab"))
    ? (params.get("tab") ?? "route")
    : "route"
  const select = (id: string) =>
    router.replace(id === "route" ? pathname : `${pathname}?tab=${id}`, { scroll: false })

  if (run.isError)
    return <ErrorState error={run.error} onRetry={() => run.refetch()} className="flex-1" />
  if (run.data === undefined) return <Loading />
  const report = run.data
  return (
    <div className="flex min-h-0 flex-1 lg:h-[calc(100svh-3.5rem)]">
      <div className="relative flex min-w-0 flex-1 flex-col">
        <RunHeader
          report={report}
          actions={
            <>
              {!chatOpen && <ChatToggle onOpen={() => setChatOpen(true)} />}
              <ChatSheet report={report} />
            </>
          }
        />
        <AttentionBar report={report} />
        <div className="mt-2 border-b">
          <RunTabs
            tabs={tabs}
            active={active}
            label={t("run.title", { part: report.task.part_id })}
            onChange={select}
          />
        </div>
        <div
          role="tabpanel"
          id={`panel-${active}`}
          aria-labelledby={`tab-${active}`}
          className="relative flex min-h-0 flex-1 flex-col"
        >
          {active === "route" && (
            <Pipeline report={report} initialStep={stepParam(params.get("step"))} />
          )}
          <TabBody report={report} active={active} />
        </div>
      </div>
      <ChatAside report={report} open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  )
}
