"use client"

import { ChevronLeftIcon, ChevronRightIcon, TriangleAlertIcon } from "lucide-react"
import { motion } from "motion/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { RiskBadge } from "./risk-badge"
import { alternatives, blockedReasons, machineRisk, type Rejection, stepTools } from "./step-facts"

type Report = RunReport

export interface StepDetailProps {
  readonly report: Report
  readonly index: number
  readonly machines: readonly CatalogMachine[]
  readonly onStep: (index: number) => void
}

function Rejections({ items }: { readonly items: readonly Rejection[] }) {
  const { t } = useT()
  if (items.length === 0) return null
  return (
    <ul className="grid gap-1 text-sm">
      {items.map((item) => (
        <li key={item.machineId} className="flex gap-2">
          <span className="font-mono text-muted-foreground">{item.machineId}</span>
          <span>{t(item.reason)}</span>
        </li>
      ))}
    </ul>
  )
}

function Fact({ label, children }: { readonly label: string; readonly children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm">{children}</span>
    </div>
  )
}

function RoutedBody({ report, index, machines }: Omit<StepDetailProps, "onStep">) {
  const { t, locale } = useT()
  const step = report.steps[index]
  if (step === undefined) return null
  const machine = machines.find((item) => item.machine_id === step.machine_id)
  const tools = stepTools(report, step.operation_id, step.number)
  const minutes = (value: number) =>
    t("run.step.minutes", { value: formatNumber(locale, value, 1) })
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-mono text-sm">{step.machine_id}</span>
        <span className="text-sm text-muted-foreground">{machine?.model ?? step.workplace}</span>
        <RiskBadge risk={machineRisk(report, step.machine_id)} />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Fact label={t("run.step.setup")}>{minutes(step.setup_min)}</Fact>
        <Fact label={t("run.step.piece")}>{minutes(step.piece_min)}</Fact>
        <div className="col-span-2">
          <Fact label={t("run.step.elements")}>
            <span className="flex flex-wrap gap-1">
              {step.element_ids.map((id) => (
                <Badge key={id} variant="secondary" className="font-mono">
                  {id}
                </Badge>
              ))}
            </span>
          </Fact>
        </div>
      </div>
      {tools.length > 0 && <Fact label={t("run.step.tools")}>{tools.slice(0, 4).join(", ")}</Fact>}
      <Rejections items={alternatives(step)} />
    </div>
  )
}

function BlockedBody({ report, index }: Omit<StepDetailProps, "onStep" | "machines">) {
  const { t } = useT()
  const operation = report.blocked[index - report.steps.length]
  if (operation === undefined) return null
  return (
    <div className="grid gap-3">
      <span className="inline-flex items-center gap-2 text-sm text-warning">
        <TriangleAlertIcon className="size-4" aria-hidden="true" />
        {t("run.step.blockedReason")}
      </span>
      <Rejections items={blockedReasons(operation.reason)} />
    </div>
  )
}

export function StepDetail({ report, index, machines, onStep }: StepDetailProps) {
  const { t } = useT()
  const total = report.steps.length + report.blocked.length
  const routed = index < report.steps.length
  const step = routed ? report.steps[index] : undefined
  const name = step?.name ?? report.blocked[index - report.steps.length]?.name ?? ""
  return (
    <motion.section
      key={index}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.14 } }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      aria-live="polite"
      className="pointer-events-auto grid w-full max-w-xl gap-4 rounded-2xl border bg-card/85 p-5 shadow-2xl backdrop-blur-xl"
    >
      <header className="flex items-start gap-3">
        <div className="grid min-w-0 flex-1 gap-1">
          <span className="font-mono text-xs text-muted-foreground">
            {step?.number ?? ""}{" "}
            {step?.operation_id ?? report.blocked[index - report.steps.length]?.operation_id}
          </span>
          <h2 className="text-lg font-medium text-balance">{name}</h2>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.step.previous")}
            disabled={index === 0}
            onClick={() => onStep(index - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.step.next")}
            disabled={index >= total - 1}
            onClick={() => onStep(index + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </header>
      {routed ? (
        <RoutedBody report={report} index={index} machines={machines} />
      ) : (
        <BlockedBody report={report} index={index} />
      )}
    </motion.section>
  )
}
