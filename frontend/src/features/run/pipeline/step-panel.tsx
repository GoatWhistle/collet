"use client"

import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import type { StageData } from "./stages"
import { BlankBody, BlockedBody, RoutedBody } from "./step-detail"

export interface StepPanelProps {
  readonly report: RunReport
  readonly stage: StageData
  readonly total: number
  readonly changed: boolean
  readonly machines: readonly CatalogMachine[]
  readonly onStep: (index: number) => void
  readonly onClose: () => void
}

function Body({ report, stage, machines, changed }: Omit<StepPanelProps, "onStep" | "onClose">) {
  const step = report.steps[stage.index - 1]
  const blocked = report.blocked[stage.index - 1 - report.steps.length]
  if (stage.kind === "blank") return <BlankBody report={report} />
  if (stage.kind === "blocked" && blocked !== undefined)
    return <BlockedBody report={report} operation={blocked} />
  if (step === undefined) return null
  return <RoutedBody report={report} step={step} machines={machines} changed={changed} />
}

export function StepPanel(props: StepPanelProps) {
  const { stage, total, onStep, onClose } = props
  const { t } = useT()
  const blank = stage.kind === "blank"
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16, transition: { duration: 0.14 } }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      aria-live="polite"
      className="pointer-events-auto flex max-h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border bg-card/90 shadow-2xl backdrop-blur-xl"
    >
      <header className="flex items-start gap-2 border-b px-5 pt-4 pb-4">
        <div className="grid min-w-0 flex-1 gap-1.5">
          <span className="flex gap-2 font-mono text-xs text-muted-foreground">
            {blank ? (
              t("run.pipeline.start")
            ) : (
              <>
                <span>{stage.number}</span>
                <span>{stage.operationId}</span>
              </>
            )}
          </span>
          <motion.h2
            key={stage.key}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="font-heading text-lg leading-snug font-medium text-balance"
          >
            {blank ? t("run.pipeline.blank") : stage.name}
          </motion.h2>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.step.previous")}
            disabled={stage.index === 0}
            onClick={() => onStep(stage.index - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.step.next")}
            disabled={stage.index >= total - 1}
            onClick={() => onStep(stage.index + 1)}
          >
            <ChevronRightIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.pipeline.close")}
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </div>
      </header>
      <motion.div
        key={stage.key}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-5 py-5"
      >
        <Body {...props} />
      </motion.div>
    </motion.aside>
  )
}
