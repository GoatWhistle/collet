"use client"

import { ArrowUpRightIcon, ExternalLinkIcon, ImageIcon } from "lucide-react"
import { motion } from "motion/react"
import { type ReactNode, useEffect, useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDocumentBlob, useRunDocuments } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "../motion"
import { QuietEmpty } from "../pending-documents"
import type { RunReport } from "../report"

function usePdfViewer(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  useEffect(() => setEnabled(window.navigator.pdfViewerEnabled !== false), [])
  return enabled
}

function useObjectUrl(blob: Blob | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (blob === undefined) return
    const next = URL.createObjectURL(
      blob.type === "" ? new Blob([blob], { type: "application/pdf" }) : blob,
    )
    setUrl(next)
    return () => {
      URL.revokeObjectURL(next)
      setUrl(null)
    }
  }, [blob])
  return url
}

export function SketchCard({
  report,
  onOpen,
}: {
  readonly report: RunReport
  readonly onOpen: (number: string) => void
}) {
  const { t } = useT()
  const documents = useRunDocuments(report.run_id)
  const listed = documents.data?.documents.some((file) => file.kind === "sketch") === true
  const blob = useDocumentBlob(report.run_id, "sketch", listed)
  const url = useObjectUrl(blob.data)
  const viewer = usePdfViewer()
  const sketches = report.cards.filter((card) => card.sketch !== null)

  let body: ReactNode
  if (documents.isError)
    body = <ErrorState error={documents.error} onRetry={() => void documents.refetch()} />
  else if (documents.isPending || (listed && blob.isPending))
    body = <Skeleton className="aspect-[1.414] w-full rounded-xl" />
  else if (!listed) body = <QuietEmpty text={t("documents.sketch.empty")} />
  else if (blob.isError)
    body = <ErrorState error={blob.error} onRetry={() => void blob.refetch()} />
  else if (viewer === false) body = <QuietEmpty text={t("documents.sketch.noViewer")} />
  else if (url !== null)
    body = (
      <div className="space-y-3">
        <motion.div
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.24, ease: EASE_OUT }}
          className="overflow-hidden rounded-xl border border-line bg-white shadow-e2"
        >
          <object
            data={url}
            type="application/pdf"
            className="block aspect-[1.414] max-h-[78vh] min-h-96 w-full"
            aria-label={t("documents.sketch.frame")}
          >
            <p className="px-6 py-16 text-center text-sm text-muted-foreground">
              {t("documents.sketch.noViewer")}
            </p>
          </object>
        </motion.div>
        <Button variant="ghost" size="sm" asChild>
          <a href={url} target="_blank" rel="noreferrer">
            <ExternalLinkIcon data-icon="inline-start" aria-hidden="true" />
            {t("documents.sketch.open")}
          </a>
        </Button>
      </div>
    )

  return (
    <div className="space-y-6">
      {sketches.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={t("documents.sketch.references")}>
          {sketches.map((card) => (
            <li key={card.operation_id} className="max-w-full min-w-0">
              <button
                type="button"
                onClick={() => onOpen(card.number)}
                aria-label={t("documents.sketch.openCard", { number: card.number })}
                className="group inline-flex h-10 max-w-full min-w-0 items-center gap-2.5 rounded-lg border border-line-strong bg-surface-1 px-3 text-sm outline-none transition-colors duration-150 hover:border-signal/60 hover:bg-signal/10 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ImageIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                <span className="font-medium">{card.sketch}</span>
                <span className="text-muted-foreground tabular-nums">{card.number}</span>
                <span className="min-w-0 truncate">{card.name}</span>
                <ArrowUpRightIcon
                  className="size-4 shrink-0 text-signal-ink transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {body}
    </div>
  )
}
