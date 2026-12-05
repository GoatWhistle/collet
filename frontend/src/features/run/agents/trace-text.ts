import type { Reason } from "@/lib/i18n"
import type { TraceEntry } from "./report"

export function traceElement(trace: readonly TraceEntry[]): string | null {
  return trace.find((entry) => entry.element_id !== "")?.element_id ?? null
}

export function traceText(entry: TraceEntry, why: (reason: Reason) => string): string {
  return entry.detail == null ? entry.value : why(entry.detail)
}
