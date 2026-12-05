"use client"

import { motion } from "motion/react"
import Link from "next/link"
import type { Schemas } from "@/lib/api"
import { formatTime, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export type Run = Schemas["RunSummarySchema"]

function attention(run: Run): { readonly color: string; readonly text: string } | null {
  if (run.status === "awaiting_decision") return { color: "bg-signal", text: "awaiting" }
  if (run.blocked_count > 0) return { color: "bg-warning", text: "blocked" }
  return null
}

export function RunRow({ run, index }: { readonly run: Run; readonly index: number }) {
  const { t, locale } = useT()
  const mark = attention(run)
  const status =
    mark === null
      ? undefined
      : mark.text === "awaiting"
        ? t("home.status.awaiting_decision")
        : t("home.blocked", { count: run.blocked_count })
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index, 10) * 0.03, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        href={`/runs/${run.run_id}`}
        title={status}
        className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 transition-colors duration-(--duration-fast) hover:bg-surface-2 focus-visible:bg-surface-2"
      >
        <span className="font-medium">{run.designation}</span>
        {status !== undefined && <span className="sr-only">{status}</span>}
        <span className="ml-auto flex items-center gap-2.5 text-sm text-muted-foreground tabular-nums">
          {mark !== null && (
            <span className={cn("size-2 rounded-full", mark.color)} aria-hidden="true" />
          )}
          {formatTime(locale, run.created_at)}
        </span>
      </Link>
    </motion.li>
  )
}
