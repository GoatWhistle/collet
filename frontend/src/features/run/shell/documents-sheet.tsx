"use client"

import { FileTextIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Tabs } from "@/components/ui/tabs"
import {
  type DocumentTab,
  DocumentTabs,
  DownloadMenu,
  documentTab,
  RunDocument,
} from "@/features/run/documents"
import { type RunReport, useRunDocuments } from "@/lib/api"
import { useT } from "@/lib/i18n"

function Files({ runId }: { readonly runId: string }) {
  const documents = useRunDocuments(runId)
  return (
    <DownloadMenu
      runId={runId}
      files={documents.data?.documents ?? []}
      error={documents.error}
      onRetry={() => documents.refetch()}
    />
  )
}

export interface CardRequest {
  readonly operation: string
  readonly tab: DocumentTab
  readonly at: number
}

export interface DocumentsSheetProps {
  readonly report: RunReport
  readonly initialTab: DocumentTab | null
  readonly initialOperation: string | null
  readonly request: CardRequest | null
}

export function DocumentsSheet({
  report,
  initialTab,
  initialOperation,
  request,
}: DocumentsSheetProps) {
  const { t } = useT()
  const [open, setOpen] = useState(initialTab !== null)
  const [tab, setTab] = useState<DocumentTab>(initialTab ?? "route")
  const [operation, setOperation] = useState(initialOperation)
  const [seen, setSeen] = useState(request)
  if (request !== seen) {
    setSeen(request)
    if (request !== null) {
      setOpen(true)
      setTab(request.tab)
      setOperation(request.operation)
    }
  }
  const pending = report.status === "awaiting_decision"
  const select = (next: DocumentTab, number?: string) => {
    setTab(next)
    if (number !== undefined) setOperation(number)
  }
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="h-10 max-sm:size-11 max-sm:px-0">
          <FileTextIcon data-icon="inline-start" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("documents.open")}</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
        }}
        className="@container gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-4xl"
      >
        <Tabs
          value={tab}
          onValueChange={(value) => select(documentTab(value) ?? "route")}
          className="min-h-0 flex-1 flex-col gap-0"
        >
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-line py-3 pr-14 pl-4 sm:pl-6">
            <SheetTitle className="text-title max-sm:flex-1">{t("documents.open")}</SheetTitle>
            {!pending && (
              <>
                <DocumentTabs value={tab} className="max-sm:order-last max-sm:h-11 max-sm:w-full" />
                <div className="sm:ml-auto">
                  <Files runId={report.run_id} />
                </div>
              </>
            )}
          </div>
          <SheetDescription className="sr-only">{t("documents.description")}</SheetDescription>
          <RunDocument report={report} operation={operation} onSelect={select} />
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
