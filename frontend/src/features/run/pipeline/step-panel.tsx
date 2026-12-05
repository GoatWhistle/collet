"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { OperationBody } from "./operation-body"
import { SidePanel } from "./side-panel"
import type { StageData } from "./stages"
import { BlankBody, BlockedBody } from "./step-detail"

export interface StepPanelProps {
  readonly report: RunReport
  readonly stage: StageData
  readonly total: number
  readonly machines: readonly CatalogMachine[]
  readonly onStep: (index: number) => void
  readonly onClose: () => void
  readonly onCard: (number: string) => void
}

function Body({ report, stage, machines, onCard }: Omit<StepPanelProps, "onStep" | "onClose">) {
  const step = report.steps[stage.index - 1]
  const blocked = report.blocked[stage.index - 1 - report.steps.length]
  if (stage.kind === "blank") return <BlankBody report={report} />
  if (stage.kind === "blocked" && blocked !== undefined) return <BlockedBody operation={blocked} />
  if (step === undefined) return null
  return <OperationBody report={report} step={step} machines={machines} onCard={onCard} />
}

export function StepPanel(props: StepPanelProps) {
  const { stage, total, onStep, onClose } = props
  const { t } = useT()
  const blank = stage.kind === "blank"
  return (
    <SidePanel
      contentKey={stage.key}
      onClose={onClose}
      title={
        <>
          {!blank && (
            <span className="text-sm text-muted-foreground tabular-nums">{stage.number}</span>
          )}
          <h2 className="text-title text-balance">
            {blank ? t("run.pipeline.blank") : stage.name}
          </h2>
        </>
      }
      actions={
        <>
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
        </>
      }
    >
      <Body {...props} />
    </SidePanel>
  )
}
