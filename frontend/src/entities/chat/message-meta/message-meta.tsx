import { useClipboard } from "@/shared/hooks"
import { useFormatters, useTranslation } from "@/shared/i18n"
import { IconButton } from "@/shared/ui"
import styles from "./message-meta.module.css"

export interface MessageMetaProps {
  readonly text: string
  readonly createdAt: number
}

export function MessageMeta({ text, createdAt }: MessageMetaProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const clipboard = useClipboard()
  const label = {
    idle: t("chat:message.copy"),
    copied: t("chat:message.copied"),
    failed: t("chat:message.copyFailed"),
  }[clipboard.state]
  return (
    <div className={styles.meta}>
      <time className={styles.time} dateTime={new Date(createdAt).toISOString()}>
        {format.time(createdAt)}
      </time>
      <IconButton
        icon={clipboard.state === "copied" ? "check" : "copy"}
        label={label}
        onClick={() => clipboard.copy(text)}
      />
      <span className="visually-hidden" aria-live="polite">
        {clipboard.state === "idle" ? "" : label}
      </span>
    </div>
  )
}
