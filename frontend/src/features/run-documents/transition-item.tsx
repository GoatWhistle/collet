"use client"

import { CheckIcon } from "lucide-react"
import { checkText, useT } from "@/lib/i18n"
import { ModeStats } from "./mode-stats"
import type { Resource, TransitionPlan } from "./report"

function ResourceRow({ label, items }: { readonly label: string; readonly items: Resource[] }) {
  if (items.length === 0) return null
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="space-y-0.5">
        {items.map((item) => (
          <p key={item.resource_id}>
            <span className="mr-2 font-mono text-muted-foreground">{item.resource_id}</span>
            {item.description}
          </p>
        ))}
      </dd>
    </>
  )
}

export function TransitionItem({ transition }: { readonly transition: TransitionPlan }) {
  const { t } = useT()
  const checks = transition.checks
    .map(checkText)
    .filter((check) => check !== null)
    .map((check) => t(check.key, check.vars))
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
      <span className="pt-0.5 font-mono text-sm text-muted-foreground">{transition.number}</span>
      <div className="min-w-0 space-y-3">
        <p className="font-medium text-pretty">{transition.action}</p>
        <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)]">
          <ResourceRow
            label={t("documents.operations.tool")}
            items={transition.tool === null ? [] : [transition.tool]}
          />
          <ResourceRow
            label={t("documents.operations.holder")}
            items={transition.holder === null ? [] : [transition.holder]}
          />
          <ResourceRow
            label={t("documents.operations.workholding")}
            items={transition.workholding}
          />
          {transition.mode !== null && (
            <>
              <dt className="text-muted-foreground">{t("documents.operations.mode")}</dt>
              <dd>
                <ModeStats mode={transition.mode} />
              </dd>
            </>
          )}
        </dl>
        {checks.length > 0 && (
          <p className="flex gap-2 text-sm text-muted-foreground">
            <CheckIcon
              className="mt-0.5 size-4 shrink-0 text-success"
              aria-label={t("documents.operations.checks")}
            />
            <span>{checks.join(" · ")}</span>
          </p>
        )}
      </div>
    </li>
  )
}
