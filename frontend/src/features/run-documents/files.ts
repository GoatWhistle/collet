import type { Locale, MessageKey } from "@/lib/i18n"
import { formatNumber } from "@/lib/i18n"
import type { DocumentInfo } from "./report"

export type { DocumentInfo }

const FILE_LABELS: Record<string, MessageKey> = {
  route_card: "documents.files.route_card",
  operation_cards: "documents.files.operation_cards",
  summary: "documents.files.summary",
  workbook: "documents.files.workbook",
  sketch: "documents.files.sketch",
  package: "documents.files.package",
}

const FILE_ORDER = ["route_card", "operation_cards", "sketch", "summary", "workbook", "package"]

export function fileLabel(kind: string): MessageKey | null {
  return FILE_LABELS[kind] ?? null
}

export function sortFiles(files: readonly DocumentInfo[]): DocumentInfo[] {
  const rank = (kind: string) => {
    const index = FILE_ORDER.indexOf(kind)
    return index === -1 ? FILE_ORDER.length : index
  }
  return [...files].sort((a, b) => rank(a.kind) - rank(b.kind))
}

export function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".")
  return dot === -1 ? "" : filename.slice(dot + 1).toUpperCase()
}

export function kilobytes(locale: Locale, bytes: number): string {
  return formatNumber(locale, bytes / 1024, bytes < 10240 ? 1 : 0)
}
