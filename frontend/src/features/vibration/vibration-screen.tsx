"use client"

import { useState } from "react"
import { toast } from "sonner"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import {
  type Schemas,
  useAnalyzeVibration,
  useVibrationRecording,
  useVibrationRecordings,
} from "@/lib/api"
import { errorKey, useDocumentTitle, useT } from "@/lib/i18n"
import { AnalysisView } from "./analysis-view"
import { RecordingList } from "./recording-list"
import { UploadButton } from "./upload-button"

type Analysis = Omit<Schemas["AnalysisResponse"], "band_hz"> & {
  readonly band_hz: readonly number[]
}

export function VibrationScreen() {
  const { t } = useT()
  useDocumentTitle("vibration.title")
  const recordings = useVibrationRecordings()
  const [selected, setSelected] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState<Analysis | null>(null)
  const names = recordings.data?.names ?? []
  const active = uploaded === null ? (selected ?? names[0] ?? null) : null
  const stored = useVibrationRecording(active)
  const analyze = useAnalyzeVibration()

  const onUpload = (file: File) =>
    analyze.mutate(file, {
      onSuccess: (analysis) => setUploaded(analysis),
      onError: (error) => toast.error(t(errorKey(error))),
    })
  const onSelect = (name: string) => {
    setUploaded(null)
    setSelected(name)
  }
  const analysis = uploaded ?? stored.data ?? null

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 pt-10 pb-16 md:px-8 md:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <h1 className="text-headline">{t("vibration.title")}</h1>
          <p className="max-w-2xl text-sm text-pretty text-muted-foreground">
            {t("vibration.lead")}
          </p>
        </div>
        <UploadButton busy={analyze.isPending} onFile={onUpload} />
      </header>
      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="min-w-0">
          {recordings.isPending && <Skeleton className="h-64 w-full rounded-xl" />}
          {recordings.isError && (
            <ErrorState error={recordings.error} onRetry={() => recordings.refetch()} compact />
          )}
          {recordings.isSuccess && (
            <RecordingList
              names={names}
              active={uploaded === null ? active : null}
              uploaded={uploaded?.name ?? null}
              onSelect={onSelect}
            />
          )}
        </aside>
        <div className="min-w-0">
          {uploaded === null && stored.isPending && active !== null && (
            <Skeleton className="h-96 w-full rounded-xl" />
          )}
          {uploaded === null && stored.isError && (
            <ErrorState error={stored.error} onRetry={() => stored.refetch()} />
          )}
          {analysis !== null && <AnalysisView key={analysis.name} analysis={analysis} />}
        </div>
      </div>
    </div>
  )
}
