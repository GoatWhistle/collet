"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { ControlCard } from "./control/control-card"
import { DocumentBar } from "./document-bar"
import { EASE_OUT } from "./motion"
import { OperationCards } from "./operations/operation-cards"
import { PendingDocuments } from "./pending-documents"
import type { RunReport } from "./report"
import { RouteCard } from "./route/route-card"
import { SketchCard } from "./sketch/sketch-card"
import { type DocumentTab, documentTabTitle } from "./tabs"

export interface RunDocumentProps {
  readonly report: RunReport
  readonly tab: DocumentTab
  readonly operation: string | null
  readonly onSelect: (tab: DocumentTab, operation?: string) => void
}

function Body({ report, tab, operation, onSelect }: RunDocumentProps) {
  const open = (number: string) => onSelect("operations", number)
  if (report.status === "awaiting_decision") return <PendingDocuments />
  if (tab === "route") return <RouteCard report={report} onOpen={open} />
  if (tab === "operations")
    return (
      <OperationCards
        report={report}
        focus={operation}
        onSelect={open}
        onSketch={() => onSelect("sketch")}
      />
    )
  if (tab === "control") return <ControlCard report={report} />
  return <SketchCard report={report} onOpen={open} />
}

export function RunDocument(props: RunDocumentProps) {
  const { t } = useT()
  return (
    <article className="flex min-w-0 flex-col gap-6">
      <DocumentBar report={props.report} tab={props.tab} onSelect={(tab) => props.onSelect(tab)} />
      <motion.div
        key={props.tab}
        id="document-panel"
        role="tabpanel"
        aria-labelledby={`document-tab-${props.tab}`}
        aria-label={t(documentTabTitle[props.tab])}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: EASE_OUT }}
        className="min-w-0"
      >
        <Body {...props} />
      </motion.div>
    </article>
  )
}
