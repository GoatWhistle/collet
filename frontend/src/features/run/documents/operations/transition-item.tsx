"use client"

import { motion } from "motion/react"
import { checkText, useT } from "@/lib/i18n"
import { rise } from "../../motion"
import type { Resource, TransitionPlan } from "../report"
import { ModeStats } from "./mode-stats"

function ResourceLine({ item, muted }: { readonly item: Resource; readonly muted?: boolean }) {
  return (
    <p className={muted === true ? "text-muted-foreground" : undefined}>
      <span className="mr-2 font-medium text-foreground">{item.resource_id}</span>
      {item.description}
    </p>
  )
}

export interface TransitionItemProps {
  readonly transition: TransitionPlan
  readonly index: number
}

export function TransitionItem({ transition, index }: TransitionItemProps) {
  const { t } = useT()
  const checks = transition.checks
    .map((check) => checkText(check.text))
    .filter((check) => check !== null)
    .map((check) => t(check.key, check.vars))
  return (
    <motion.li {...rise(index)} className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
      <span className="relative z-10 flex size-8 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-sm tabular-nums inset-shadow-bevel">
        {transition.number}
      </span>
      <div className="min-w-0 space-y-2 pt-1">
        <p className="font-medium text-pretty">{transition.action}</p>
        <div className="space-y-0.5 text-sm">
          {transition.tool !== null && <ResourceLine item={transition.tool} />}
          {transition.holder !== null && <ResourceLine item={transition.holder} muted />}
        </div>
        {transition.mode !== null && (
          <div className="text-sm">
            <ModeStats mode={transition.mode} />
          </div>
        )}
        {checks.length > 0 && (
          <p className="text-sm text-pretty text-muted-foreground">{checks.join(", ")}</p>
        )}
      </div>
    </motion.li>
  )
}
