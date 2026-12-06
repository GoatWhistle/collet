"use client"

import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { useVibrationRecordings } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { RecordingTable, RecordingTableSkeleton } from "./recording-table"
import { UploadButton } from "./upload-button"
import { useRecordings } from "./use-recordings"
import { useUpload } from "./use-upload"

export function VibrationScreen() {
  const { t } = useT()
  useDocumentTitle("vibration.title")
  const params = useSearchParams()
  const recordings = useVibrationRecordings()
  const names = recordings.data?.names ?? []
  const [picked, setPicked] = useState<string | null | undefined>(
    params.get("recording") ?? undefined,
  )
  const upload = useUpload()
  const table = useRecordings(names, upload.upload)
  const [revealed, setRevealed] = useState(false)
  const ready = recordings.isSuccess && table.settled
  useEffect(() => {
    if (ready) setRevealed(true)
  }, [ready])
  const open = picked === undefined ? table.firstOpen : picked

  const onFile = (file: File) => {
    setPicked(undefined)
    void upload.add(file)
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
        <RecordingTableSkeleton count={names.length} />
      ) : empty ? (
        <p className="text-muted-foreground">{t("vibration.empty")}</p>
      ) : (
        <RecordingTable
          rows={table.rows}
          open={open}
          onToggle={(id) => setPicked(open === id ? null : id)}
        />
      )}
    </div>
  )
}
