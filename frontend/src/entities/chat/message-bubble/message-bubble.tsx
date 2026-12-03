import { clsx } from "clsx"
import type { ReactNode } from "react"
import { useTranslation } from "@/shared/i18n"
import { type BlockRenderers, Button, Icon, Markdown } from "@/shared/ui"
import type { ChatMessage } from "../chat-model"
import { MessageMeta } from "../message-meta/message-meta"
import { MessageSteps } from "../message-steps/message-steps"
import styles from "./message-bubble.module.css"
import { useReplyErrorText } from "./use-reply-error-text"

export interface MessageBubbleProps {
  readonly message: ChatMessage
  readonly blocks?: BlockRenderers | undefined
  readonly contentLang?: string | undefined
  readonly onRetry?: (() => void) | undefined
  readonly actions?: ReactNode
  readonly className?: string | undefined
}

function Pending() {
  const { t } = useTranslation()
  return (
    <span className={styles.pending} role="status">
      <span className={styles.dot} />
      <span className={styles.dot} />
      <span className={styles.dot} />
      <span className="visually-hidden">{t("chat:message.thinking")}</span>
    </span>
  )
}

function Problem({ message, onRetry }: Pick<MessageBubbleProps, "message" | "onRetry">) {
  const { t } = useTranslation()
  const errorText = useReplyErrorText()
  const failed = message.status === "failed"
  return (
    <div className={styles.problem} role={failed ? "alert" : "status"} data-tone={message.status}>
      <Icon name="alert" size="sm" />
      <span>{failed ? errorText(message.error) : t("chat:message.stopped")}</span>
      {onRetry === undefined ? null : (
        <Button variant="secondary" size="compact" icon="retry" onClick={onRetry}>
          {t("chat:message.retry")}
        </Button>
      )}
    </div>
  )
}

function Reply({ message, blocks, contentLang, onRetry }: MessageBubbleProps) {
  const streaming = message.status === "streaming"
  const problem = message.status === "failed" || message.status === "stopped"
  return (
    <>
      <MessageSteps steps={message.steps} />
      {message.text === "" && streaming ? <Pending /> : null}
      {message.text === "" ? null : (
        <Markdown blocks={blocks} streaming={streaming} lang={contentLang}>
          {message.text}
        </Markdown>
      )}
      {problem ? <Problem message={message} onRetry={onRetry} /> : null}
    </>
  )
}

export function MessageBubble(props: MessageBubbleProps) {
  const { message, contentLang, className } = props
  const { t } = useTranslation()
  if (message.role === "user")
    return (
      <article
        className={clsx(styles.row, styles.outgoing, className)}
        aria-label={t("chat:message.you")}
      >
        <p className={styles.bubble} lang={contentLang}>
          {message.text}
        </p>
        <div className={styles.actions}>
          <MessageMeta text={message.text} createdAt={message.createdAt} />
        </div>
      </article>
    )
  return (
    <article
      className={clsx(styles.row, styles.incoming, className)}
      aria-label={t("chat:message.assistant")}
      aria-busy={message.status === "streaming"}
    >
      <div className={styles.bubble}>
        <Reply {...props} />
      </div>
      {message.status === "streaming" ? null : (
        <div className={styles.actions}>
          <MessageMeta text={message.text} createdAt={message.createdAt} />
          {props.actions}
        </div>
      )}
    </article>
  )
}
