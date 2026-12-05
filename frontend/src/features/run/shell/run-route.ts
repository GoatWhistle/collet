import { DOCUMENT_TABS, type DocumentTab } from "@/features/run-documents"

export type RunTabId = "route" | "docs" | "forecast" | "agents"

export interface RunLocation {
  readonly tab: RunTabId
  readonly doc: DocumentTab
  readonly operation: string | null
}

const LEGACY: Record<string, RunTabId> = { risks: "forecast", changes: "route" }

function docOf(value: string | null): DocumentTab | null {
  return DOCUMENT_TABS.find((item) => item === value) ?? null
}

export function readLocation(params: URLSearchParams): RunLocation {
  const raw = params.get("tab") ?? "route"
  const operation = params.get("op")
  if (raw.startsWith("card-"))
    return { tab: "docs", doc: docOf(raw.slice(5)) ?? "route", operation }
  const tab: RunTabId =
    raw === "docs" || raw === "forecast" || raw === "agents" ? raw : (LEGACY[raw] ?? "route")
  return { tab, doc: docOf(params.get("doc")) ?? "route", operation }
}

export function locationQuery(location: Partial<RunLocation> & { tab: RunTabId }): string {
  const query = new URLSearchParams()
  if (location.tab !== "route") query.set("tab", location.tab)
  if (location.tab === "docs" && location.doc !== undefined && location.doc !== "route")
    query.set("doc", location.doc)
  if (location.tab === "docs" && location.operation != null) query.set("op", location.operation)
  const text = query.toString()
  return text === "" ? "" : `?${text}`
}
