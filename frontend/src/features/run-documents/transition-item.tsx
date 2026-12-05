"use client"

import { useT } from "@/lib/i18n"
import { Code } from "./chips"
import { ModeStats } from "./mode-stats"
import type { Resource, TransitionPlan } from "./report"

function ResourceLine({ label, items }: { readonly label: string; readonly items: Resource[] }) {
  if (items.length === 0) return null
  return (
    <div className="grid gap-1 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-4">
      <dt className="eyebrow sm:pt-1">{label}</dt>
      <dd className="space-y-1">
        {items.map((item) => (
          <p key={item.resource_id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <Code>{item.resource_id}</Code>
            <span>{item.description}</span>
          </p>
        ))}
      </dd>
    </div>
  )
}

export function TransitionItem({ transition }: { readonly transition: TransitionPlan }) {
  const { t } = useT()
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
      <span className="pt-0.5 font-mono text-xs text-muted-foreground">{transition.number}</span>
      <div className="min-w-0 space-y-4">
        <p className="text-pretty">{transition.action}</p>
        <dl className="space-y-2.5">
          {transition.tool === null ? (
            <div className="text-xs text-muted-foreground">{t("documents.operations.noTool")}</div>
          ) : (
            <ResourceLine label={t("documents.operations.tool")} items={[transition.tool]} />
          )}
          <ResourceLine
            label={t("documents.operations.holder")}
            items={transition.holder === null ? [] : [transition.holder]}
          />
          <ResourceLine
            label={t("documents.operations.workholding")}
            items={transition.workholding}
          />
        </dl>
        {transition.mode !== null && <ModeStats mode={transition.mode} />}
        {transition.checks.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("documents.operations.checks")}>
            {transition.checks.map((check) => (
              <li
                key={check}
                className="max-w-full rounded-xs border border-line-strong bg-sunken px-2 py-0.5 font-mono text-[0.7rem] break-all text-muted-foreground"
              >
                {check}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}
