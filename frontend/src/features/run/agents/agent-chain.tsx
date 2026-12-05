"use client"

import { type MessageKey, useT } from "@/lib/i18n"
import { agentResult, latestRuns } from "./agent-metrics"
import type { AgentRun } from "./report"

const FILE = /^A\d/

export function AgentChain({ agents }: { readonly agents: readonly AgentRun[] }) {
  const { t, locale } = useT()
  return (
    <ol className="divide-y divide-line rounded-xl border border-line bg-surface-1">
      {latestRuns(agents).map(({ run, rounds }, index) => (
        <li
          key={run.agent}
          className="grid gap-x-4 gap-y-0.5 px-4 py-3 @2xl:grid-cols-[1.5rem_9rem_minmax(0,1fr)_auto] @2xl:items-baseline"
        >
          <span className="hidden text-muted-foreground tabular-nums @2xl:block">{index + 1}</span>
          <span className="font-medium">{t(`agents.roles.${run.agent}` as MessageKey)}</span>
          <span className="text-pretty tabular-nums">
            {[
              ...agentResult(run, t, locale),
              ...(rounds > 1 ? [t("agents.iterations", { count: rounds })] : []),
            ].join(", ")}
          </span>
          <span className="text-sm text-muted-foreground">
            {run.consumed.filter((item) => FILE.test(item)).join(", ")}
          </span>
        </li>
      ))}
    </ol>
  )
}
