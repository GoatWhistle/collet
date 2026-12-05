"use client"

import { ArrowRightIcon } from "lucide-react"
import { type MessageKey, useT } from "@/lib/i18n"
import { agentResult, latestRuns } from "./agent-metrics"
import type { AgentRun } from "./report"

function useItemName() {
  const { t } = useT()
  return (item: string) =>
    /^A\d/.test(item) ? item : t(`agents.items.${item}` as MessageKey) || item
}

export function AgentChain({ agents }: { readonly agents: readonly AgentRun[] }) {
  const { t, locale } = useT()
  const name = useItemName()
  return (
    <ol className="divide-y divide-line rounded-xl border border-line bg-surface-1">
      {latestRuns(agents).map(({ run, rounds }, index) => (
        <li
          key={run.agent}
          className="grid gap-x-6 gap-y-1 px-4 py-3 @2xl:grid-cols-[1.5rem_10rem_minmax(0,1fr)_minmax(0,12rem)] @2xl:items-baseline"
        >
          <span className="hidden text-muted-foreground tabular-nums @2xl:block">{index + 1}</span>
          <span className="font-medium">
            {t(`agents.roles.${run.agent}` as MessageKey)}
            {rounds > 1 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {t("agents.iterations", { count: rounds })}
              </span>
            )}
          </span>
          <span className="grid gap-0.5">
            <span className="text-pretty tabular-nums">
              {agentResult(run, t, locale).join(", ")}
            </span>
            <span className="text-sm text-pretty text-muted-foreground">
              {run.consumed.map(name).join(", ")}
            </span>
          </span>
          <span className="flex items-baseline gap-1.5 text-sm text-pretty text-muted-foreground">
            <ArrowRightIcon className="size-3.5 shrink-0 translate-y-0.5" aria-hidden="true" />
            {run.handoff.map(name).join(", ")}
          </span>
        </li>
      ))}
    </ol>
  )
}
