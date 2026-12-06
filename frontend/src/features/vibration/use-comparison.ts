"use client"

import { useVibrationAnalyses } from "@/lib/api"
import {
  type Analysis,
  compatible,
  type Deviation,
  defaultReference,
  deviationOf,
  type RowKind,
  type Summary,
  summaryOf,
} from "./comparison"

export interface Upload {
  readonly file: File
  readonly self: Analysis
  readonly versus: Analysis | null
  readonly comparing: boolean
}

export interface Row {
  readonly id: string
  readonly name: string
  readonly kind: RowKind
  readonly uploaded: boolean
  readonly analysis: Analysis | null
  readonly summary: Summary | null
  readonly deviation: Deviation
  readonly error: Error | null
  readonly retry: () => void
}

export interface Comparison {
  readonly settled: boolean
  readonly reference: string | null
  readonly referenceAnalysis: Analysis | null
  readonly analyses: ReadonlyMap<string, Analysis>
  readonly same: readonly Row[]
  readonly other: readonly Row[]
  readonly firstOpen: string | null
}

const IDLE = () => undefined

function uploadRow(upload: Upload, referenceAnalysis: Analysis | null): Row {
  const peer = referenceAnalysis !== null && compatible(upload.self, referenceAnalysis)
  const deviation: Deviation =
    upload.versus !== null
      ? deviationOf(upload.versus)
      : { kind: upload.comparing ? "pending" : "none" }
  return {
    id: `upload:${upload.self.name}`,
    name: upload.self.name,
    kind: peer ? "peer" : "self",
    uploaded: true,
    analysis: peer ? upload.versus : upload.self,
    summary: summaryOf(upload.self),
    deviation: peer ? deviation : { kind: "none" },
    error: null,
    retry: IDLE,
  }
}

type Query = ReturnType<typeof useVibrationAnalyses>[number]

function storedRow(
  name: string,
  query: Query | undefined,
  analysis: Analysis | null,
  reference: string | null,
  compared: Query | undefined,
): Row {
  const base = {
    id: name,
    name,
    uploaded: false,
    summary: analysis === null ? null : summaryOf(analysis),
    error: query?.error ?? null,
    retry: () => void query?.refetch(),
  }
  if (name === reference)
    return { ...base, kind: "reference", analysis, deviation: { kind: "reference" } }
  if (compared === undefined)
    return { ...base, kind: "self", analysis, deviation: { kind: "none" } }
  const versus = compared.data
  return {
    ...base,
    kind: "peer",
    analysis: versus ?? null,
    deviation:
      versus !== undefined
        ? deviationOf(versus)
        : { kind: compared.isPending ? "pending" : "none" },
    error: compared.error ?? base.error,
    retry: () => void compared.refetch(),
  }
}

export function useComparison(
  names: readonly string[],
  chosen: string | null,
  upload: Upload | null,
): Comparison {
  const own = useVibrationAnalyses(names.map((name) => ({ name, norm: null })))
  const analyses = new Map<string, Analysis>()
  names.forEach((name, index) => {
    const data = own[index]?.data
    if (data !== undefined) analyses.set(name, data)
  })
  const ownSettled = own.every((query) => !query.isPending)
  const reference =
    chosen !== null && names.includes(chosen)
      ? chosen
      : ownSettled
        ? defaultReference(names, analyses)
        : null
  const referenceAnalysis = reference === null ? null : (analyses.get(reference) ?? null)
  const peers = names.filter((name) => {
    const analysis = analyses.get(name)
    return (
      name !== reference &&
      analysis !== undefined &&
      referenceAnalysis !== null &&
      compatible(analysis, referenceAnalysis)
    )
  })
  const versus = useVibrationAnalyses(peers.map((name) => ({ name, norm: reference })))

  const rows = names.map((name, index) =>
    storedRow(name, own[index], analyses.get(name) ?? null, reference, versus[peers.indexOf(name)]),
  )

  const added = upload === null ? [] : [uploadRow(upload, referenceAnalysis)]
  const sameRows = rows.filter((row) => row.kind !== "self")
  const same = [
    ...added.filter((row) => row.kind === "peer"),
    ...sameRows.filter((row) => row.kind === "reference"),
    ...sameRows.filter((row) => row.kind === "peer"),
  ]
  const other = [
    ...added.filter((row) => row.kind === "self"),
    ...rows.filter((row) => row.kind === "self"),
  ]
  const shares = same.flatMap((row) =>
    row.deviation.kind === "share" ? [{ id: row.id, share: row.deviation.share }] : [],
  )
  const worst = shares.reduce<{ id: string; share: number } | undefined>(
    (best, item) => (best === undefined || item.share > best.share ? item : best),
    undefined,
  )
  return {
    settled: ownSettled && versus.every((query) => !query.isPending),
    reference,
    referenceAnalysis,
    analyses,
    same,
    other,
    firstOpen: added[0]?.id ?? worst?.id ?? same[0]?.id ?? other[0]?.id ?? null,
  }
}
