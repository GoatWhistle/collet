import type { MessageKey } from "@/lib/i18n"
import { numberedText, operationNumber } from "../shell/operation-numbers"
import type { RunReport } from "./report"

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

const OPERATION = "(OP\\d+[A-Z]?)"
const LINKS: readonly { readonly pattern: RegExp; readonly key: MessageKey }[] = [
  {
    pattern: new RegExp(`${OPERATION}_needs_base_from_blocked_${OPERATION}`, "g"),
    key: "risks.checks.baseFromBlocked",
  },
  {
    pattern: new RegExp(`${OPERATION}_requires_${OPERATION}`, "g"),
    key: "risks.checks.requires",
  },
]

export function operationList(report: RunReport, ids: readonly string[]): string[] {
  return [...new Set(ids)].map((id) => operationNumber(report, id))
}

export function checkDetail(
  report: RunReport,
  detail: string,
  t: Translate,
  why: (text: string) => string,
): string {
  for (const { pattern, key } of LINKS) {
    const pairs = [...detail.matchAll(pattern)]
    if (pairs.length === 0) continue
    const after = operationList(
      report,
      pairs.map((pair) => pair[1] ?? ""),
    )
    const before = operationList(
      report,
      pairs.map((pair) => pair[2] ?? ""),
    )
    return t(key, { count: after.length, after: after.join(", "), before: before.join(", ") })
  }
  return why(numberedText(report, detail.replace(/\bP\d+[A-Z]*: /g, ""))).replaceAll("; ", ", ")
}
