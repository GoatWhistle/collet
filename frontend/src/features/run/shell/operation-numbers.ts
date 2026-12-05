import type { RunReport } from "@/lib/api"

const OPERATION = /\bOP\d+[A-Z]?\b/g

export function operationNumber(report: RunReport, id: string): string {
  const number = report.steps.find((step) => step.operation_id === id)?.number
  if (number !== undefined) return number
  const blocked = report.blocked.find((operation) => operation.operation_id === id)
  return blocked === undefined ? id : `«${blocked.name}»`
}

export function operationsIn(report: RunReport, text: string): string[] {
  return [...new Set([...text.matchAll(OPERATION)].map((match) => match[0]))].map((id) =>
    operationNumber(report, id),
  )
}

export function numberedText(report: RunReport, text: string): string {
  return text.replace(OPERATION, (id) => operationNumber(report, id))
}
