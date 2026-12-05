"use client"

import { motion } from "motion/react"
import type { ReactNode } from "react"
import { TabsContent } from "@/components/ui/tabs"
import { EASE_OUT } from "../motion"
import { ControlCard } from "./control/control-card"
import { OperationCards } from "./operations/operation-cards"
import { PendingDocuments } from "./pending-documents"
import type { RouteStepData, RunReport } from "./report"
import { RouteCard } from "./route/route-card"
import { SketchCard } from "./sketch/sketch-card"
import type { DocumentTab } from "./tabs"

const SCROLL = "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 text-base sm:px-6"

export interface RunDocumentProps {
  readonly report: RunReport
  readonly operation: string | null
  readonly onSelect: (tab: DocumentTab, operation?: string) => void
}

function Panel({ value, children }: { readonly value: DocumentTab; readonly children: ReactNode }) {
  return (
    <TabsContent value={value} data-document-scroll="" className={SCROLL}>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: EASE_OUT }}
      >
        {children}
      </motion.div>
    </TabsContent>
  )
}

export function RunDocument({ report, operation, onSelect }: RunDocumentProps) {
  if (report.status === "awaiting_decision")
    return (
      <div className={SCROLL}>
        <PendingDocuments />
      </div>
    )
  const open = (number: string) => onSelect("operations", number)
  const openStep = (step: RouteStepData) =>
    report.control !== null &&
    report.control.number === step.number &&
    report.control.operation_id === step.operation_id
      ? onSelect("control")
      : open(step.number)
  return (
    <>
      <Panel value="route">
        <RouteCard report={report} onOpen={openStep} />
      </Panel>
      <Panel value="operations">
        <OperationCards
          report={report}
          focus={operation}
          onSelect={open}
          onSketch={() => onSelect("sketch")}
        />
      </Panel>
      <Panel value="control">
        <ControlCard report={report} />
      </Panel>
      <Panel value="sketch">
        <SketchCard report={report} onOpen={open} />
      </Panel>
    </>
  )
}
