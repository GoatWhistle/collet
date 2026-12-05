"use client"

import { ChevronDownIcon, FileCheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { FileDrop } from "@/components/forms/file-drop"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { usePartTask } from "@/lib/api"
import { formatDateTime, formatNumber, formatSize, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const REVEAL = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0, transition: { duration: 0.16 } },
  transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
} as const

const FIELDS = {
  material: "w-28",
  blank: "w-32",
  part: "w-32",
  batch: "w-14",
  elements: "w-full max-w-72",
  forecast: "w-44",
} as const

type Field = keyof typeof FIELDS

function TaskView({ partId }: { readonly partId: string }) {
  const { t, locale } = useT()
  const task = usePartTask(partId)
  if (task.isError && !task.isFetching)
    return <ErrorState compact error={task.error} onRetry={() => task.refetch()} />
  const data = task.data
  const values: Record<Field, string> | null =
    data === undefined
      ? null
      : {
          material: data.material,
          blank: t("wizard.task.size", { size: formatSize(locale, data.blank_mm) }),
          part: t("wizard.task.size", { size: formatSize(locale, data.part_mm) }),
          batch: t("wizard.task.pieces", { value: formatNumber(locale, data.batch) }),
          elements: data.elements,
          forecast: t("wizard.task.horizon", {
            at: formatDateTime(locale, data.forecast_at),
            hours: formatNumber(locale, data.horizon_h),
          }),
        }
  return (
    <dl
      aria-busy={values === null}
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-sm"
    >
      {(Object.keys(FIELDS) as Field[]).map((field) => (
        <div key={field} className="col-span-2 grid grid-cols-subgrid">
          <dt className="text-muted-foreground">{t(`wizard.task.fields.${field}`)}</dt>
          <dd className="text-pretty tabular-nums">
            {values === null ? (
              <Skeleton className={cn("my-0.5 h-4", FIELDS[field])} />
            ) : (
              values[field]
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

interface StoredTaskProps {
  readonly partId: string
  readonly useStored: boolean
  readonly onStored: (value: boolean) => void
}

function StoredTask({ partId, useStored, onStored }: StoredTaskProps) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  return (
    <div
      className={cn(
        "rounded-lg border border-line-strong bg-surface-1 inset-shadow-bevel shadow-e1 transition-colors duration-200",
        useStored && "border-signal/60 bg-signal/5",
      )}
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3">
        <label htmlFor="wizard-stored-task" className="contents">
          <span
            className={cn(
              "row-span-2 grid size-10 cursor-pointer place-items-center rounded-lg bg-muted transition-colors duration-200",
              useStored && "bg-signal/15 text-signal-ink",
            )}
          >
            <FileCheckIcon className="size-4" aria-hidden="true" />
          </span>
          <span className="cursor-pointer self-end text-sm font-medium">
            {t("wizard.task.stored")}
          </span>
        </label>
        <Switch
          id="wizard-stored-task"
          className="row-span-2"
          checked={useStored}
          onCheckedChange={onStored}
        />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="wizard-task-view"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-11 items-center gap-1 self-start justify-self-start rounded-sm text-sm text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-6"
        >
          {t(open ? "wizard.task.hide" : "wizard.task.view")}
          <ChevronDownIcon
            className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="view" id="wizard-task-view" {...REVEAL} className="overflow-hidden">
            <div className="border-t border-line px-4 py-3.5 sm:pl-18">
              <TaskView partId={partId} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export interface TaskStepProps {
  readonly partId: string | null
  readonly hasStored: boolean
  readonly useStored: boolean
  readonly file: File | null
  readonly onStored: (value: boolean) => void
  readonly onFile: (file: File | null) => void
}

export function TaskStep({ partId, hasStored, useStored, file, onStored, onFile }: TaskStepProps) {
  const { t } = useT()
  return (
    <div className="grid gap-4">
      {hasStored && partId !== null && (
        <StoredTask partId={partId} useStored={useStored} onStored={onStored} />
      )}
      <AnimatePresence initial={false}>
        {!useStored && (
          <motion.div key="file" {...REVEAL} className="overflow-hidden">
            <div className="p-0.5">
              <FileDrop
                label={t("wizard.task.file")}
                labelHidden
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
