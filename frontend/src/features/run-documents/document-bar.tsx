"use client"

import { DownloadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { documentUrl, useRunDocuments } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { DownloadMenu } from "./download-menu"
import type { RunReport } from "./report"
import {
  DOCUMENT_TABS,
  type DocumentTab,
  documentKind,
  documentTabLabel,
  documentTabTitle,
} from "./tabs"

export interface DocumentBarProps {
  readonly report: RunReport
  readonly tab: DocumentTab
  readonly onSelect: (tab: DocumentTab) => void
}

function Download({ report, tab }: Omit<DocumentBarProps, "onSelect">) {
  const { t } = useT()
  const documents = useRunDocuments(report.run_id)
  const files = documents.data?.documents ?? []
  const file = files.find((item) => item.kind === documentKind[tab])
  if (report.status === "awaiting_decision") return null
  return (
    <div className="flex shrink-0 items-center gap-1">
      {file === undefined ? (
        <Button variant="outline" disabled>
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          {t("common.actions.download")}
        </Button>
      ) : (
        <Button variant="outline" asChild>
          <a href={documentUrl(report.run_id, file.kind)} download={file.filename}>
            <DownloadIcon data-icon="inline-start" aria-hidden="true" />
            {t("common.actions.download")}
          </a>
        </Button>
      )}
      <DownloadMenu runId={report.run_id} files={files} />
    </div>
  )
}

export function DocumentBar({ report, tab, onSelect }: DocumentBarProps) {
  const { t } = useT()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex rounded-lg bg-surface-3 p-1">
        {DOCUMENT_TABS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === tab}
            onClick={() => onSelect(item)}
            className={cn(
              "h-9 rounded-md px-3 text-sm transition-colors",
              item === tab
                ? "bg-surface-1 text-foreground shadow-e1"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="lg:hidden">{t(documentTabLabel[item])}</span>
            <span className="hidden lg:inline">{t(documentTabTitle[item])}</span>
          </button>
        ))}
      </div>
      <Download report={report} tab={tab} />
    </div>
  )
}
