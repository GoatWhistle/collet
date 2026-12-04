import type { useTranslation } from "@/shared/i18n"

type TFunction = ReturnType<typeof useTranslation>["t"]

export const AGENTS = [
  "requirements",
  "geometry",
  "forecast",
  "route",
  "transitions",
  "verifier",
  "documents",
] as const

export type AgentName = (typeof AGENTS)[number]

export function isAgent(value: string): value is AgentName {
  return (AGENTS as readonly string[]).includes(value)
}

const METRICS = new Set([
  "norms",
  "size",
  "elements",
  "matched",
  "extra_faces",
  "model",
  "operations",
  "blocked",
  "cards",
  "returned_to_route",
  "documents",
  "questions",
  "findings",
  "errors",
  "repairs",
  "excluded_assignments",
  "pending_decisions",
])

export function metricLabel(t: TFunction, key: string): string {
  if (key.startsWith("risk_")) return t("run:metric.risk", { machine: key.slice(5) })
  return METRICS.has(key) ? t(`run:metric.${key}` as "run:metric.norms") : key
}

const ARTIFACTS = new Set([
  "norms",
  "part_card",
  "element_matches",
  "machine_risks",
  "route",
  "operation_cards",
  "rejected_assignments",
  "route_card",
  "summary",
  "workbook",
  "sketch",
  "package",
  "directives",
  "repair_actions",
  "verified_route",
  "waiting_for_engineer",
])

export function artifactLabel(t: TFunction, key: string): string {
  return ARTIFACTS.has(key) ? t(`run:artifact.${key}` as "run:artifact.norms") : key
}
