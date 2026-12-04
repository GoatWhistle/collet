"use client"

import { ControlCard } from "./control-card"
import { DocumentHeader } from "./document-header"
import { OperationCards } from "./operation-cards"
import { PendingDocuments } from "./pending-documents"
import type { RunReport } from "./report"
import { RouteCard } from "./route-card"
import { SketchCard } from "./sketch-card"
import type { DocumentTab } from "./tabs"

export interface RunDocumentProps {
  readonly report: RunReport
  readonly tab: DocumentTab
}

function Body({ report, tab }: RunDocumentProps) {
  if (report.status === "awaiting_decision") return <PendingDocuments />
  if (tab === "route") return <RouteCard report={report} />
  if (tab === "operations") return <OperationCards report={report} />
  if (tab === "control") return <ControlCard report={report} />
  return <SketchCard report={report} />
}

export function RunDocument({ report, tab }: RunDocumentProps) {
  return (
    <article className="flex min-w-0 flex-col gap-8">
      <DocumentHeader report={report} tab={tab} />
      <Body key={tab} report={report} tab={tab} />
    </article>
  )
}
