import { clsx } from "clsx"
import { type ReactNode, useLayoutEffect, useRef } from "react"
import { useTranslation } from "@/shared/i18n"
import { ScrollArea } from "@/shared/ui"
import styles from "./transcript.module.css"

export interface TranscriptProps {
  readonly children: ReactNode
  readonly followKey: string
  readonly contentKey: string
  readonly className?: string | undefined
}

const STICK_DISTANCE = 48

export function Transcript({ children, followKey, contentKey, className }: TranscriptProps) {
  const { t } = useTranslation()
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const followed = useRef(followKey)

  useLayoutEffect(() => {
    const element = scroller.current
    if (element === null) return
    if (followed.current !== followKey) {
      followed.current = followKey
      stick.current = true
    }
    if (stick.current && contentKey !== "") element.scrollTop = element.scrollHeight
  }, [followKey, contentKey])

  const track = () => {
    const element = scroller.current
    if (element === null) return
    stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < STICK_DISTANCE
  }

  return (
    <ScrollArea
      ref={scroller}
      className={clsx(styles.transcript, className)}
      onScroll={track}
      role="log"
      aria-label={t("chat:transcript.label")}
      aria-live="off"
      tabIndex={0}
    >
      <div className={styles.column}>{children}</div>
    </ScrollArea>
  )
}
