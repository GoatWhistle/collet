import { useEffect, useRef, useState } from "react"
import { useRunMessages, useSendMessage } from "@/entities/run"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { Button, Card, EmptyState, ErrorState, ScrollArea, Skeleton } from "@/shared/ui"
import { Composer } from "./composer"
import { MessageItem } from "./message-item"
import styles from "./plan-dialog.module.css"

export interface PlanDialogProps {
  readonly runId: string
  readonly onRevision: (runId: string) => void
}

const EXAMPLES = ["pin", "forbid", "why", "setups"] as const

function Suggestions({
  items,
  onPick,
}: {
  readonly items: readonly string[]
  readonly onPick: (text: string) => void
}) {
  return (
    <div className={styles.suggestions}>
      {items.map((text) => (
        <Button key={text} variant="secondary" size="compact" onClick={() => onPick(text)}>
          <span lang="ru">{text}</span>
        </Button>
      ))}
    </div>
  )
}

export function PlanDialog({ runId, onRevision }: PlanDialogProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const thread = useRunMessages(runId)
  const send = useSendMessage(runId)
  const [draft, setDraft] = useState("")
  const area = useRef<HTMLDivElement>(null)
  const messages = thread.data?.messages ?? []
  const last = messages[messages.length - 1]
  const suggestions = last?.role === "agent" ? last.payload.suggestions : []
  const submit = (text: string) =>
    send.mutate(text, {
      onSuccess: (turn) => {
        setDraft("")
        if (turn.run_id !== runId) onRevision(turn.run_id)
      },
    })
  useEffect(() => {
    const node = area.current
    if (node !== null && messages.length > 0) node.scrollTop = node.scrollHeight
  }, [messages.length])
  return (
    <Card title={t("run:dialog.title")} description={t("run:dialog.description")}>
      {thread.isError ? (
        <ErrorState title={errorText(thread.error)} onRetry={() => void thread.refetch()} />
      ) : thread.data === undefined ? (
        <Skeleton lines={3} />
      ) : messages.length === 0 ? (
        <EmptyState
          icon="chat"
          title={t("run:dialog.emptyTitle")}
          description={t("run:dialog.emptyHint")}
          action={
            <Suggestions
              items={EXAMPLES.map((key) => t(`run:dialog.examples.${key}`))}
              onPick={submit}
            />
          }
        />
      ) : (
        <ScrollArea ref={area} className={styles.transcript} aria-live="polite">
          <ol className={styles.messages}>
            {messages.map((message) => (
              <MessageItem key={message.message_id} message={message} currentRunId={runId} />
            ))}
          </ol>
        </ScrollArea>
      )}
      {suggestions.length > 0 ? <Suggestions items={suggestions} onPick={submit} /> : null}
      <Composer
        value={draft}
        pending={send.isPending}
        onChange={setDraft}
        onSend={() => submit(draft.trim())}
      />
      {send.isError ? (
        <ErrorState title={errorText(send.error)} onRetry={() => submit(send.variables)} />
      ) : null}
    </Card>
  )
}
