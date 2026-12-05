"use client"

import { ArrowRightIcon, TriangleAlertIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

export interface LaunchErrorProps {
  readonly error: unknown
  readonly onToTask: () => void
}

export function LaunchError({ error, onToTask }: LaunchErrorProps) {
  const { t } = useT()
  const taskMissing = error instanceof ApiError && error.code === "task_required"
  return (
    <AnimatePresence initial={false}>
      {error !== null && (
        <motion.div
          key="error"
          role="alert"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
          className="flex flex-wrap items-center gap-3 rounded-lg bg-danger/10 px-4 py-3 text-sm"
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
  )
}
