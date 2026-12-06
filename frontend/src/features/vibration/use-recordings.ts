"use client"

import { useVibrationAnalyses } from "@/lib/api"
import { type Analysis, type Summary, summaryOf } from "./analysis"

export interface Row {
  readonly id: string
  readonly name: string
  readonly uploaded: boolean
  readonly analysis: Analysis | null
  readonly summary: Summary | null
  readonly error: Error | null
  readonly retry: () => void
}

export interface Recordings {
  readonly settled: boolean
  readonly rows: readonly Row[]
  readonly firstOpen: string | null
}

const IDLE = () => undefined

function outlierWeight(row: Row): number {
  const outliers = row.summary?.outliers
  return outliers === null || outliers === undefined ? -1 : outliers.d * 2 + outliers.c
}

export function useRecordings(names: readonly string[], upload: Analysis | null): Recordings {
  const queries = useVibrationAnalyses(names)
  const stored: Row[] = names.map((name, index) => {
    const query = queries[index]
    const analysis = query?.data ?? null
    return {
      id: name,
      name,
      uploaded: false,
      analysis,
      summary: analysis === null ? null : summaryOf(analysis),
      error: query?.error ?? null,
      retry: () => void query?.refetch(),
    }
  })
  const added: Row[] =
    upload === null
      ? []
      : [
          {
            id: `upload:${upload.name}`,
            name: upload.name,
            uploaded: true,
            analysis: upload,
            summary: summaryOf(upload),
            error: null,
            retry: IDLE,
          },
        ]
  const worst = stored.reduce<Row | undefined>(
    (best, row) => (best === undefined || outlierWeight(row) > outlierWeight(best) ? row : best),
    undefined,
  )
  return {
    settled: queries.every((query) => !query.isPending),
    rows: [...added, ...stored],
    firstOpen: added[0]?.id ?? worst?.id ?? null,
  }
}
