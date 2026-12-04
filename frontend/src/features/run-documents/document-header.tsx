"use client"

import { DownloadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { documentUrl, useRunDocuments } from "@/lib/api"
import { formatSize, useT } from "@/lib/i18n"
import { DownloadMenu } from "./download-menu"
import type { RunReport } from "./report"
import { type DocumentTab, documentKind, documentTabTitle } from "./tabs"

export interface DocumentHeaderProps {
  readonly report: RunReport
  readonly tab: DocumentTab
}

export function DocumentHeader({ report, tab }: DocumentHeaderProps) {
  const { t, locale } = useT()
  const documents = useRunDocuments(report.run_id)
  const files = documents.data?.documents ?? []
  const file = files.find((item) => item.kind === documentKind[tab])
  const pending = report.status === "awaiting_decision"
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight text-balance">
          {t(documentTabTitle[tab])}
        </h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="text-foreground">{report.task.name}</span>
          <span className="font-mono">{report.task.part_id}</span>
          <span>{report.task.material}</span>
          <span>{t("documents.meta.batch", { count: report.task.batch })}</span>
          <span>
            {t("documents.meta.blank", { size: formatSize(locale, report.task.blank_mm) })}
          </span>
        </p>
      </div>
      {!pending && (
        <div className="flex shrink-0 items-center gap-1">
          {file === undefined ? (
            <Button
              variant="outline"
              size="lg"
              className="max-sm:h-11"
              disabled
              title={
                documents.isPending ? t("documents.files.loading") : t("documents.files.missing")
              }
            >
              <DownloadIcon data-icon="inline-start" aria-hidden="true" />
              {t("common.actions.download")}
            </Button>
          ) : (
            <Button variant="outline" size="lg" className="max-sm:h-11" asChild>
              <a href={documentUrl(report.run_id, file.kind)} download={file.filename}>
                <DownloadIcon data-icon="inline-start" aria-hidden="true" />
                {t("common.actions.download")}
              </a>
            </Button>
          )}
          <DownloadMenu runId={report.run_id} files={files} />
        </div>
      )}
    </header>
  )
}
