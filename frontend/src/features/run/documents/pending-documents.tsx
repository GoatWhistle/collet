"use client"

import { HourglassIcon } from "lucide-react"
import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "../motion"

export function PendingDocuments() {
  const { t } = useT()
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-line-strong bg-sunken/40 px-6 py-16 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full border border-line-strong bg-surface-2 inset-shadow-bevel">
        <HourglassIcon className="size-5 text-signal-ink" aria-hidden="true" />
      </span>
      <div className="max-w-sm space-y-2">
        <p className="font-medium text-balance">{t("documents.pending.title")}</p>
        <p className="text-sm text-pretty text-muted-foreground">{t("documents.pending.body")}</p>
      </div>
    </motion.div>
  )
}

export function QuietEmpty({ text }: { readonly text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-line-strong bg-sunken/40 px-6 py-12 text-center text-sm text-muted-foreground">
      {text}
    </p>
  )
}
