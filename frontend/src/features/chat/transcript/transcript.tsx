import { clsx } from "clsx"
import { type ReactNode, useRef } from "react"
import { useTranslation } from "@/shared/i18n"
import { ScrollArea } from "@/shared/ui"
import styles from "./transcript.module.css"
import { useFollowBottom } from "./use-follow-bottom"

export interface TranscriptProps {
  readonly children: ReactNode
  readonly followKey: string
  readonly contentKey: string
  readonly className?: string | undefined
}

export function Transcript({ children, followKey, contentKey, className }: TranscriptProps) {
  const { t } = useTranslation()
  const scroller = useRef<HTMLDivElement>(null)
  const follow = useFollowBottom(scroller, followKey, contentKey)
  return (
    <ScrollArea
      ref={scroller}
      className={clsx(styles.transcript, className)}
      {...follow}
      role="log"
      aria-label={t("chat:transcript.label")}
      aria-live="off"
      tabIndex={0}
    >
      <div className={styles.column}>{children}</div>
    </ScrollArea>
  )
}
