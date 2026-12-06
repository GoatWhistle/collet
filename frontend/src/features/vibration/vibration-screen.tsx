"use client"

import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { useVibrationRecordings } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { RecordingTable, RecordingTableSkeleton } from "./recording-table"
import { ReferencePicker } from "./reference-picker"
import { UploadButton } from "./upload-button"
import { useComparison } from "./use-comparison"
import { useUpload } from "./use-upload"

export function VibrationScreen() {
  const { t } = useT()
  useDocumentTitle("vibration.title")
  const params = useSearchParams()
  const recordings = useVibrationRecordings()
  const names = recordings.data?.names ?? []
  const [chosen, setChosen] = useState<string | null>(params.get("reference"))
  const [picked, setPicked] = useState<string | null | undefined>(
    params.get("recording") ?? undefined,
  )
  const upload = useUpload()
  const comparison = useComparison(names, chosen, upload.upload)
  const [revealed, setRevealed] = useState(false)
  const ready = recordings.isSuccess && comparison.settled
  useEffect(() => {
    if (ready) setRevealed(true)
  }, [ready])
  const open = picked === undefined ? comparison.firstOpen : picked

  const onReference = (next: string) => {
    setChosen(next)
    setPicked(null)
    upload.rebase(next, comparison.analyses.get(next) ?? null)
  }
  const onFile = (file: File) => {
    setPicked(undefined)
    void upload.add(file, comparison.reference, comparison.referenceAnalysis)
  }
  const empty = names.length === 0 && upload.upload === null

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 pt-10 pb-16 md:px-8 md:pt-14">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-headline">{t("vibration.title")}</h1>
        <UploadButton busy={upload.busy} onFile={onFile} />
      </header>
      {recordings.isError ? (
        <ErrorState error={recordings.error} onRetry={() => recordings.refetch()} />
      ) : !revealed ? (
        <div className="grid gap-4">
          <div className="h-11 md:h-9" />
          <RecordingTableSkeleton count={names.length} />
        </div>
      ) : empty ? (
        <p className="text-muted-foreground">{t("vibration.empty")}</p>
      ) : (
        <div className="grid gap-4">
          <ReferencePicker names={names} value={comparison.reference} onChange={onReference} />
          <RecordingTable
            comparison={comparison}
            open={open}
            onToggle={(id) => setPicked(open === id ? null : id)}
          />
        </div>
      )}
    </div>
  )
}
