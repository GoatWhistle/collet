"use client"

import { CheckIcon } from "lucide-react"
import { motion } from "motion/react"
import { checkText, useT } from "@/lib/i18n"
import { rise } from "../motion"
import type { Resource, TransitionPlan } from "../report"
import { ModeStats } from "./mode-stats"

function ResourceRow({ label, items }: { readonly label: string; readonly items: Resource[] }) {
  if (items.length === 0) return null
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="space-y-0.5">
        {items.map((item) => (
          <p key={item.resource_id}>
            <span className="mr-2 font-medium">{item.resource_id}</span>
            {item.description}
          </p>
        ))}
      </dd>
    </>
  )
}

export interface TransitionItemProps {
  readonly transition: TransitionPlan
  readonly index: number
}

export function TransitionItem({ transition, index }: TransitionItemProps) {
  const { t } = useT()
  const checks = transition.checks
    .map(checkText)
    .filter((check) => check !== null)
    .map((check) => t(check.key, check.vars))
  return (
    <motion.li {...rise(index)} className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4">
      <span className="relative z-10 flex size-8 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-sm tabular-nums inset-shadow-bevel">
        {transition.number}
      </span>
      <div className="min-w-0 space-y-3 pt-1">
        <p className="font-medium text-pretty">{transition.action}</p>
        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)]">
          <ResourceRow
            label={t("documents.operations.tool")}
            items={transition.tool === null ? [] : [transition.tool]}
          />
          <ResourceRow
            label={t("documents.operations.holder")}
            items={transition.holder === null ? [] : [transition.holder]}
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
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {checks.map((check) => (
              <li key={check} className="inline-flex items-center gap-1.5">
                <CheckIcon className="size-3.5 shrink-0 text-success" aria-hidden="true" />
                {check}
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.li>
  )
}
