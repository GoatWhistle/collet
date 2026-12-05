"use client"

import { FileCheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { FileDrop } from "@/components/forms/file-drop"
import { Switch } from "@/components/ui/switch"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface TaskStepProps {
  readonly hasStored: boolean
  readonly useStored: boolean
  readonly file: File | null
  readonly onStored: (value: boolean) => void
  readonly onFile: (file: File | null) => void
}

export function TaskStep({ hasStored, useStored, file, onStored, onFile }: TaskStepProps) {
  const { t } = useT()
  return (
    <div className="grid gap-4">
      {hasStored && (
        <label
          htmlFor="wizard-stored-task"
          className={cn(
            "flex min-h-16 cursor-pointer items-center gap-4 rounded-lg border border-line-strong bg-surface-1 inset-shadow-bevel shadow-e1 px-4 py-3 transition-colors duration-200",
            useStored && "border-signal/60 bg-signal/5",
          )}
        >
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-lg bg-muted transition-colors duration-200",
              useStored && "bg-signal/15 text-signal-ink",
            )}
          >
            <FileCheckIcon className="size-4" aria-hidden="true" />
          </span>
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-sm font-medium">{t("wizard.task.stored")}</span>
            <span className="text-xs text-muted-foreground">{t("wizard.task.storedHint")}</span>
          </span>
          <Switch id="wizard-stored-task" checked={useStored} onCheckedChange={onStored} />
        </label>
      )}
      <AnimatePresence initial={false}>
        {!useStored && (
          <motion.div
            key="file"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0, transition: { duration: 0.16 } }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="p-0.5">
              <FileDrop
                label={t("wizard.task.file")}
                hint={t("wizard.task.fileHint")}
                accept=".docx"
                file={file}
                onChange={onFile}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
