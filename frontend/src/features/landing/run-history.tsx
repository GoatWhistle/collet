"use client"

import { motion } from "motion/react"
import Link from "next/link"
import { useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { type Schemas, useRuns } from "@/lib/api"
import { formatDateTime, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Run = Schemas["RunSummarySchema"]
const SKELETONS = ["a", "b", "c", "d", "e", "f"]

type Tone = "completed" | "awaiting_decision" | "blocked"

const COLORS: Record<Tone, string> = {
  completed: "text-success",
  awaiting_decision: "text-signal-ink",
  blocked: "text-warning",
}

function toneOf(run: Run): Tone {
  if (run.status === "awaiting_decision") return "awaiting_decision"
  return run.blocked_count > 0 ? "blocked" : "completed"
}

function Row({ run, index }: { readonly run: Run; readonly index: number }) {
  const { t, locale } = useT()
  const tone = toneOf(run)
  const note =
    tone === "blocked"
      ? t("home.blocked", { count: run.blocked_count })
      : tone === "awaiting_decision"
        ? t("home.status.awaiting_decision")
        : null
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(index, 10) * 0.03, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        href={`/runs/${run.run_id}`}
        className="group flex min-h-11 items-center gap-3 rounded-md px-3 py-2 transition-colors duration-(--duration-fast) hover:bg-surface-2 focus-visible:bg-surface-2"
      >
        <span className="font-mono font-medium">{run.designation}</span>
        {note !== null && <span className={cn("text-sm", COLORS[tone])}>{note}</span>}
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          {formatDateTime(locale, run.created_at)}
        </span>
      </Link>
    </motion.li>
  )
}

export function RunHistory() {
  const { t } = useT()
  const [limit, setLimit] = useState(12)
  const runs = useRuns(limit)
  if (runs.isError) return <ErrorState error={runs.error} onRetry={() => runs.refetch()} compact />
  if (runs.data === undefined)
    return (
      <div className="grid gap-2" aria-busy="true">
        {SKELETONS.map((key) => (
          <Skeleton key={key} className="h-14 rounded-md" />
        ))}
      </div>
    )
  if (runs.data.runs.length === 0)
    return <p className="px-3 py-6 text-sm text-muted-foreground">{t("home.empty")}</p>
  return (
    <div className="grid gap-2">
      <ul className="grid gap-0.5">
        {runs.data.runs.map((run, index) => (
          <Row key={run.run_id} run={run} index={index} />
        ))}
      </ul>
      {runs.data.runs.length >= limit && limit < 100 && (
        <Button
          variant="ghost"
          className="h-10 justify-self-start text-muted-foreground"
          onClick={() => setLimit((value) => Math.min(value + 24, 100))}
        >
          {t("home.more")}
        </Button>
      )}
    </div>
  )
}
