import { formatPercent, type Locale, type MessageKey } from "@/lib/i18n"
import type { AgentRun } from "./report"

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

function metric(run: AgentRun, key: string): string | undefined {
  return run.metrics.find((entry) => entry[0] === key)?.[1]
}

function count(run: AgentRun, key: string): number {
  return Number(metric(run, key) ?? 0)
}

function forecastLine(run: AgentRun, locale: Locale): string[] {
  return run.metrics.flatMap(([key = "", value = "0"]) =>
    key.startsWith("risk_") ? [`${key.slice(5)} ${formatPercent(locale, Number(value))}`] : [],
  )
}

export function agentResult(run: AgentRun, t: Translate, locale: Locale): string[] {
  const positive = (key: string, message: MessageKey) =>
    count(run, key) > 0 ? [t(message, { count: count(run, key) })] : []
  switch (run.agent) {
    case "requirements":
      return [t("agents.metrics.norms", { count: count(run, "norms") })]
    case "geometry":
      return [
        t("agents.metrics.size", { value: (metric(run, "size") ?? "").replaceAll(" x ", " × ") }),
        t("agents.metrics.matched", {
          found: count(run, "matched"),
          total: count(run, "elements"),
        }),
      ]
    case "forecast":
      return forecastLine(run, locale)
    case "route":
      return [
        t("agents.metrics.operations", { count: count(run, "operations") }),
        ...positive("blocked", "agents.metrics.blocked"),
      ]
    case "transitions":
      return [
        t("agents.metrics.cards", { count: count(run, "cards") }),
        ...positive("returned_to_route", "agents.metrics.returned"),
      ]
    case "verifier":
      return count(run, "findings") === 0
        ? [t("agents.metrics.clean")]
        : [
            t("agents.metrics.findings", { count: count(run, "findings") }),
            ...positive("repairs", "agents.metrics.repairs"),
          ]
    case "documents":
      return [
        t("agents.metrics.documents", { count: count(run, "documents") }),
        ...positive("questions", "agents.metrics.questions"),
      ]
    default:
      return run.metrics.map(([key, value]) => `${key} ${value}`)
  }
}

export function latestRuns(runs: readonly AgentRun[]): { run: AgentRun; rounds: number }[] {
  const order: string[] = []
  const last = new Map<string, AgentRun>()
  const rounds = new Map<string, number>()
  for (const run of runs) {
    if (!last.has(run.agent)) order.push(run.agent)
    last.set(run.agent, run)
    rounds.set(run.agent, (rounds.get(run.agent) ?? 0) + 1)
  }
  return order.flatMap((agent) => {
    const run = last.get(agent)
    return run === undefined ? [] : [{ run, rounds: rounds.get(agent) ?? 1 }]
  })
}
