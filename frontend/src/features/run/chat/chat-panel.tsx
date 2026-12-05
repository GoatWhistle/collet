"use client"

import { PanelRightCloseIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ErrorState } from "@/components/states/error-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { type RunReport, useRunMessages, useSendMessage } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import { BriefingBlock } from "./briefing-block"
import { Composer } from "./composer"
import { DecisionCard } from "./decision-card"
import { MessageItem } from "./message-item"

export interface ChatPanelProps {
  readonly report: RunReport
  readonly onClose?: () => void
}

function Thread({
  report,
  onSuggestion,
}: {
  readonly report: ChatPanelProps["report"]
  readonly onSuggestion: (text: string) => void
}) {
  const { t } = useT()
  const messages = useRunMessages(report.run_id)
  if (messages.isError)
    return <ErrorState error={messages.error} onRetry={() => messages.refetch()} compact />
  if (messages.data === undefined)
    return (
      <div className="grid gap-2">
        <Skeleton className="h-12 w-3/4 rounded-xl" />
        <Skeleton className="h-16 w-2/3 justify-self-end rounded-xl" />
      </div>
    )
  if (messages.data.messages.length === 0)
    return <p className="px-1 text-sm text-muted-foreground text-pretty">{t("run.chat.empty")}</p>
  return (
    <ol className="grid gap-4">
      {messages.data.messages.map((message) => (
        <MessageItem
          key={message.message_id}
          message={message}
          currentRunId={report.run_id}
          onSuggestion={onSuggestion}
        />
      ))}
    </ol>
  )
}

export function ChatPanel({ report, onClose }: ChatPanelProps) {
  const { t } = useT()
  const router = useRouter()
  const send = useSendMessage(report.run_id)
  const [draft, setDraft] = useState("")
  const end = useRef<HTMLDivElement>(null)
  const open = report.decisions.filter((decision) => decision.chosen === null)
  useEffect(() => {
    if (send.isPending || send.isSuccess)
      end.current?.scrollIntoView({ block: "end", behavior: "smooth" })
  }, [send.isPending, send.isSuccess])
  const submit = () =>
    send.mutate(draft.trim(), {
      onSuccess: (turn) => {
        setDraft("")
        if (turn.run_id !== report.run_id) router.push(`/runs/${turn.run_id}`)
      },
    })
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
        <h2 className="text-subtitle">{t("run.chat.title")}</h2>
        {onClose !== undefined && (
          <Button
            variant="ghost"
            size="icon-lg"
            className="ml-auto"
            aria-label={t("run.chat.close")}
            onClick={onClose}
          >
            <PanelRightCloseIcon />
          </Button>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="grid gap-4">
          {open.map((decision) => (
            <DecisionCard key={decision.decision_id} runId={report.run_id} decision={decision} />
          ))}
          <BriefingBlock runId={report.run_id} />
          <Thread report={report} onSuggestion={setDraft} />
          {send.isPending && (
            <p
              className="inline-flex items-center gap-2 text-sm text-muted-foreground"
              aria-live="polite"
            >
              <Spinner />
              {t("run.chat.sending")}
            </p>
          )}
          {send.isError && (
            <p role="alert" className="text-sm text-destructive">
              {t(errorKey(send.error))}
            </p>
          )}
          <div ref={end} />
        </div>
      </div>
      <div className="shrink-0 border-t border-line bg-sunken/50 p-3">
        <Composer value={draft} pending={send.isPending} onChange={setDraft} onSend={submit} />
      </div>
    </div>
  )
}
