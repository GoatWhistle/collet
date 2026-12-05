"use client"

import { documentUrl, useRunDocuments } from "@/lib/api"
import { DocumentTabs } from "./document-tabs"
import { DownloadButton } from "./download-button"
import { DownloadMenu } from "./download-menu"
import type { RunReport } from "./report"
import { type DocumentTab, documentKind } from "./tabs"

export interface DocumentBarProps {
  readonly report: RunReport
  readonly tab: DocumentTab
  readonly onSelect: (tab: DocumentTab) => void
}

function Download({ report, tab }: Omit<DocumentBarProps, "onSelect">) {
  const documents = useRunDocuments(report.run_id)
  const files = documents.data?.documents ?? []
  const file = files.find((item) => item.kind === documentKind[tab])
  if (report.status === "awaiting_decision") return null
  return (
    <div className="flex shrink-0 items-center gap-1">
      <DownloadButton
        href={file === undefined ? null : documentUrl(report.run_id, file.kind)}
        filename={file?.filename}
      />
      <DownloadMenu runId={report.run_id} files={files} />
    </div>
  )
}

export function DocumentBar({ report, tab, onSelect }: DocumentBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <DocumentTabs tab={tab} onSelect={onSelect} />
      <Download report={report} tab={tab} />
    </div>
  )
}
