"use client"

import { ArrowUpRightIcon, CircleCheckIcon, CircleMinusIcon, CircleXIcon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import type { useRunMessages } from "@/lib/api"
import { type MessageKey, useReasonText, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Message = NonNullable<ReturnType<typeof useRunMessages>["data"]>["messages"][number]
type Outcome = Message["payload"]["outcomes"][number]

const OUTCOME: Record<
  Outcome["status"],
  { icon: typeof CircleCheckIcon; color: string; key: MessageKey }
> = {
  applied: { icon: CircleCheckIcon, color: "text-success", key: "run.chat.outcome.applied" },
  rejected: { icon: CircleXIcon, color: "text-danger", key: "run.chat.outcome.rejected" },
  unused: { icon: CircleMinusIcon, color: "text-muted-foreground", key: "run.chat.outcome.unused" },
}

function OutcomeRow({ outcome }: { readonly outcome: Outcome }) {
  const { t } = useT()
  const why = useReasonText()
  const style = OUTCOME[outcome.status]
  const Icon = style.icon
  return (
    <li className="flex gap-2 text-sm">
      <Icon className={cn("mt-0.5 size-4 shrink-0", style.color)} aria-label={t(style.key)} />
      <span className="grid gap-0.5">
        <span lang="ru">{outcome.text}</span>
        {outcome.reason !== "" && (
          <span lang="ru" className="text-muted-foreground">
            {why(outcome.reason)}
          </span>
        )}
      </span>
    </li>
  )
}

export interface MessageItemProps {
  readonly message: Message
  readonly currentRunId: string
  readonly onSuggestion: (text: string) => void
}

export function MessageItem({ message, currentRunId, onSuggestion }: MessageItemProps) {
  const { t } = useT()
  const why = useReasonText()
  const mine = message.role === "engineer"
  const payload = message.payload
  const next = payload.result_run_id
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn("grid max-w-[92%] gap-2", mine ? "justify-self-end" : "justify-self-start")}
    >
      <p
        lang="ru"
        className={cn(
          "rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap",
          mine
            ? "rounded-br-xs border border-signal/35 bg-signal/14"
            : "rounded-bl-xs border border-line bg-surface-2 inset-shadow-bevel",
        )}
      >
        {mine ? message.body : why(message.body)}
      </p>
      {payload.outcomes.length > 0 && (
        <ul className="grid gap-1.5 px-1">
          {payload.outcomes.map((outcome) => (
            <OutcomeRow key={`${outcome.text}-${outcome.status}`} outcome={outcome} />
          ))}
        </ul>
      )}
      {payload.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1">
          {payload.suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              lang="ru"
              onClick={() => onSuggestion(suggestion)}
              className="min-h-9 rounded-md border border-line-strong bg-surface-1 px-3 text-xs inset-shadow-bevel transition-colors duration-(--duration-fast) hover:border-signal/60 hover:bg-signal/10"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      {next !== null && next !== undefined && next !== currentRunId && (
        <Link
          href={`/runs/${next}`}
          className="inline-flex min-h-9 items-center gap-1 px-1 text-sm text-signal-ink hover:underline"
        >
          {t("run.chat.newRun")}
          <ArrowUpRightIcon className="size-4" aria-hidden="true" />
        </Link>
      )}
    </motion.li>
  )
}
