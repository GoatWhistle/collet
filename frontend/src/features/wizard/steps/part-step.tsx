"use client"

import { PlusIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useParts } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { PartCard } from "./part-card"
import { PartUpload } from "./part-upload"

export interface PartStepProps {
  readonly partId: string | null
  readonly stagger: boolean
  readonly uploading: boolean
  readonly onUploading: (value: boolean) => void
  readonly onChoose: (partId: string, hasTask: boolean) => void
}

export function PartStep({ partId, stagger, uploading, onUploading, onChoose }: PartStepProps) {
  const { t } = useT()
  const parts = useParts()

  if (parts.isError) return <ErrorState error={parts.error} onRetry={() => parts.refetch()} />
  if (parts.data === undefined)
    return (
      <ul className="grid grid-cols-2 gap-3" aria-busy="true">
        {[0, 1, 2, 3].map((key) => (
          <li key={key}>
            <Skeleton className="h-24 rounded-lg" />
          </li>
        ))}
      </ul>
    )

  const list = parts.data.parts
  return (
    <AnimatePresence mode="wait" initial={false}>
      {uploading ? (
        <PartUpload
          key="upload"
          onCancel={() => onUploading(false)}
          onDone={(id, hasTask) => {
            onUploading(false)
            onChoose(id, hasTask)
          }}
        />
      ) : (
        <motion.div
          key="grid"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          className="grid gap-3"
        >
          {list.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("wizard.part.empty")}</p>
          )}
          <ul className="grid grid-cols-2 gap-3">
            {list.map((part, index) => (
              <PartCard
                key={part.part_id}
                part={part}
                order={index}
                stagger={stagger}
                selected={part.part_id === partId}
                onSelect={() => onChoose(part.part_id, part.has_task)}
              />
            ))}
            <motion.li
              layout
              initial={stagger ? { opacity: 0, y: 12 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: stagger ? 0.04 * list.length : 0 }}
            >
              <button
                type="button"
                onClick={() => onUploading(true)}
                className={cn(
                  "grid min-h-24 w-full place-content-center justify-items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground outline-none",
                  "transition-colors duration-200 hover:border-signal/60 hover:bg-signal/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                )}
              >
                <PlusIcon className="size-4" aria-hidden="true" />
                {t("wizard.part.upload")}
              </button>
            </motion.li>
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
