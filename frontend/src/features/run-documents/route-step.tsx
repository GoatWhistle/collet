"use client"

import { CogIcon, ScanSearchIcon, TruckIcon } from "lucide-react"
import { motion } from "motion/react"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { Code, Minutes } from "./chips"
import { rise } from "./motion"
import type { RouteStepData } from "./report"

const KIND_ICONS = { machining: CogIcon, transport: TruckIcon, control: ScanSearchIcon } as const

const KIND_LABELS: Record<string, MessageKey> = {
  machining: "documents.route.kind.machining",
  transport: "documents.route.kind.transport",
  control: "documents.route.kind.control",
}

export interface RouteStepProps {
  readonly step: RouteStepData
  readonly index: number
}

export function RouteStep({ step, index }: RouteStepProps) {
  const { t, locale } = useT()
  const Icon = KIND_ICONS[step.kind as keyof typeof KIND_ICONS] ?? CogIcon
  const kind = KIND_LABELS[step.kind]
  const unit = t("common.units.min")
  const whole = step.element_ids.includes("*")
  return (
    <motion.li
      {...rise(index)}
      className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 rounded-lg py-4 sm:grid-cols-[2.25rem_minmax(0,1fr)_5.5rem_5.5rem]"
    >
      <span className="relative z-10 flex size-9 items-center justify-center rounded-full border border-line-strong bg-surface-2 inset-shadow-bevel shadow-e1">
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
        {kind !== undefined && <span className="sr-only">{t(kind)}</span>}
      </span>
      <div className="min-w-0 space-y-1.5 pt-1">
        <p className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-muted-foreground">{step.number}</span>
          <span className="font-medium text-pretty">{step.name}</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
          <Code>{step.machine_id}</Code>
          <span className="min-w-0">{step.workplace}</span>
          {whole ? (
            <span className="text-xs">{t("documents.route.allElements")}</span>
          ) : (
            step.element_ids.length > 0 && (
              <span className="flex flex-wrap gap-1" title={t("documents.route.elements")}>
                {step.element_ids.map((id) => (
                  <span
                    key={id}
                    className="rounded-xs border border-line-strong bg-surface-1 px-1 font-mono text-[0.7rem]"
                  >
                    {id}
                  </span>
                ))}
              </span>
            )
          )}
        </div>
        <p className="flex gap-5 pt-1 text-sm sm:hidden">
          <span className="text-muted-foreground">{t("documents.route.setup")}</span>
          <Minutes value={formatNumber(locale, step.setup_min, 1)} unit={unit} />
          <span className="text-muted-foreground">{t("documents.route.piece")}</span>
          <Minutes value={formatNumber(locale, step.piece_min, 1)} unit={unit} />
        </p>
      </div>
      <span className="hidden pt-1 text-right sm:block">
        <Minutes value={formatNumber(locale, step.setup_min, 1)} unit={unit} />
      </span>
      <span className="hidden pt-1 text-right sm:block">
        <Minutes value={formatNumber(locale, step.piece_min, 1)} unit={unit} />
      </span>
    </motion.li>
  )
}
