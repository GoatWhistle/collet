"use client"

import { ArrowRightIcon, RotateCwIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import type { RunMode } from "../use-wizard"
import { AgentSequence } from "./agent-sequence"
import { ModeChoice } from "./mode-choice"

export interface LaunchStepProps {
  readonly mode: RunMode
  readonly building: boolean
  readonly error: unknown
  readonly onMode: (mode: RunMode) => void
  readonly onSubmit: () => void
  readonly onToTask: () => void
}

export function LaunchStep({ mode, building, error, onMode, onSubmit, onToTask }: LaunchStepProps) {
  const { t } = useT()
  if (building) return <AgentSequence />
  const taskMissing = error instanceof ApiError && error.code === "task_required"
  return (
    <div className="grid gap-6">
      <ModeChoice mode={mode} onMode={onMode} />
      <AnimatePresence initial={false}>
        {error !== null && (
          <motion.div
            key="error"
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            className="flex flex-wrap items-center gap-3 rounded-xl bg-danger/10 px-4 py-3 text-sm"
          >
            <TriangleAlertIcon className="size-4 shrink-0 text-danger" aria-hidden="true" />
            <span className="min-w-0 flex-1">{t(errorKey(error))}</span>
            {taskMissing && (
              <Button type="button" variant="outline" className="h-11" onClick={onToTask}>
                {t("wizard.launch.toTask")}
                <ArrowRightIcon />
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <Button type="button" className="h-14 w-full gap-3 text-base" onClick={onSubmit}>
        {error === null ? <SparklesIcon /> : <RotateCwIcon />}
        {error === null ? t("wizard.launch.submit") : t("common.actions.retry")}
      </Button>
    </div>
  )
}
