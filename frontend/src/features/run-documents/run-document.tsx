"use client"

import { ControlCard } from "./control-card"
import { DocumentBar } from "./document-bar"
import { OperationCards } from "./operation-cards"
import { PendingDocuments } from "./pending-documents"
import type { RunReport } from "./report"
import { RouteCard } from "./route-card"
import { SketchCard } from "./sketch-card"
import type { DocumentTab } from "./tabs"

export interface RunDocumentProps {
  readonly report: RunReport
  readonly tab: DocumentTab
  readonly operation: string | null
  readonly onSelect: (tab: DocumentTab, operation?: string) => void
}

function Body({ report, tab, operation, onSelect }: RunDocumentProps) {
  if (report.status === "awaiting_decision") return <PendingDocuments />
  if (tab === "route")
    return <RouteCard report={report} onOpen={(id) => onSelect("operations", id)} />
  if (tab === "operations") return <OperationCards report={report} focus={operation} />
  if (tab === "control") return <ControlCard report={report} />
  return <SketchCard report={report} />
}

export function RunDocument(props: RunDocumentProps) {
  return (
    <article className="flex min-w-0 flex-col gap-6">
      <DocumentBar report={props.report} tab={props.tab} onSelect={(tab) => props.onSelect(tab)} />
      <Body key={props.tab} {...props} />
    </article>
  )
}
