import type { RunReport } from "@/lib/api"

const OPERATION = /\bOP\d+[A-Z]?\b/g

export function operationNumber(report: RunReport, id: string): string {
  return report.steps.find((step) => step.operation_id === id)?.number ?? id
}

export function operationsIn(report: RunReport, text: string): string[] {
  return [...new Set([...text.matchAll(OPERATION)].map((match) => match[0]))].map((id) =>
    operationNumber(report, id),
  )
}

export function numberedText(report: RunReport, text: string): string {
  return text.replace(OPERATION, (id) => operationNumber(report, id))
}
