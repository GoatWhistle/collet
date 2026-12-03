import type { ReactNode } from "react"
import { useTranslation } from "@/shared/i18n"
import { Button, Icon } from "@/shared/ui"
import styles from "./chat-empty.module.css"

export interface ChatEmptyProps {
  readonly title?: ReactNode
  readonly suggestions?: readonly string[] | undefined
  readonly onPick: (text: string) => void
}

export function ChatEmpty({ title, suggestions = [], onPick }: ChatEmptyProps) {
  const { t } = useTranslation()
  return (
    <div className={styles.empty} data-motion="fade">
      <Icon name="chat" size="xl" className={styles.mark} />
      <p className={styles.title}>{title ?? t("chat:empty.title")}</p>
      {suggestions.length === 0 ? null : (
        <div className={styles.suggestions}>
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              variant="secondary"
              size="compact"
              onClick={() => onPick(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
