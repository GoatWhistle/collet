import { clsx } from "clsx"
import { type ReactNode, useCallback, useRef } from "react"
import { MessageBubble } from "@/entities/chat"
import type { VoiceEnd } from "@/shared/hooks"
import { useLocale, useTranslation } from "@/shared/i18n"
import { type BlockRenderers, IconButton } from "@/shared/ui"
import { ChatEmpty } from "../chat-empty/chat-empty"
import { Composer } from "../composer/composer"
import { Transcript } from "../transcript/transcript"
import { useChatThread } from "../use-chat-thread"
import { useDictation } from "../use-dictation"
import { VoiceControls, VoiceProblemLine } from "../voice-controls/voice-controls"
import styles from "./chat-panel.module.css"

export interface ChatPanelProps {
  readonly title?: ReactNode
  readonly emptyTitle?: ReactNode
  readonly suggestions?: readonly string[] | undefined
  readonly blocks?: BlockRenderers | undefined
  readonly headerActions?: ReactNode
  readonly storageKey?: string | undefined
  readonly sendOnSilence?: boolean
  readonly headingLevel?: "h1" | "h2" | "h3"
  readonly className?: string | undefined
}

function joinDraft(draft: string, text: string): string {
  return [draft.trim(), text.trim()].filter((part) => part !== "").join(" ")
}

export function ChatPanel({
  title,
  emptyTitle,
  suggestions,
  blocks,
  headerActions,
  storageKey,
  sendOnSilence = true,
  headingLevel: Heading = "h2",
  className,
}: ChatPanelProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const chat = useChatThread(storageKey)
  const field = useRef<HTMLTextAreaElement>(null)
  const { thread, send, setDraft } = chat

  const dictated = useCallback(
    (text: string, end: VoiceEnd) => {
      const next = joinDraft(thread.draft, text)
      if (end === "silence" && sendOnSilence) return send(next)
      setDraft(next)
      requestAnimationFrame(() => {
        const element = field.current
        element?.focus()
        element?.setSelectionRange(next.length, next.length)
      })
    },
    [thread.draft, send, setDraft, sendOnSilence],
  )
  const dictation = useDictation(locale, dictated)
  const messages = thread.messages
  const last = messages.at(-1)
  const lastQuestion = messages.findLast((message) => message.role === "user")

  return (
    <section className={clsx(styles.panel, className)} aria-label={t("chat:panel.label")}>
      <header className={styles.header}>
        <Heading className={styles.title}>{title ?? t("chat:panel.title")}</Heading>
        <div className={styles.actions}>
          {headerActions}
          <IconButton
            icon="new-chat"
            label={t("chat:panel.new")}
            disabled={messages.length === 0}
            onClick={chat.reset}
          />
        </div>
      </header>
      {messages.length === 0 ? (
        <ChatEmpty title={emptyTitle} suggestions={suggestions} onPick={send} />
      ) : (
        <Transcript
          followKey={lastQuestion?.id ?? ""}
          contentKey={`${last?.id}:${last?.text.length}`}
        >
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              blocks={blocks}
              onRetry={message.role === "assistant" ? () => chat.retry(message.id) : undefined}
            />
          ))}
        </Transcript>
      )}
      <Composer
        fieldRef={field}
        value={thread.draft}
        onChange={(value) => {
          dictation.recorder.dismiss()
          setDraft(value)
        }}
        onSend={() => send(thread.draft)}
        onStop={chat.stop}
        pending={chat.pending}
        locked={dictation.active}
        live={dictation.recorder.state === "listening"}
        placeholder={dictation.active ? t("chat:voice.speak") : undefined}
        tools={<VoiceControls recorder={dictation.recorder} available={dictation.available} />}
        problem={<VoiceProblemLine problem={dictation.recorder.problem} />}
      />
      <p className="visually-hidden" aria-live="polite">
        {last?.role === "assistant" && last.status === "done" ? t("chat:message.ready") : ""}
      </p>
    </section>
  )
}
