import { ChatPanel } from "@/features/chat"
import { useDocumentTitle, useTranslation } from "@/shared/i18n"
import styles from "./chat-page.module.css"

export function ChatPage() {
  const { t } = useTranslation()
  useDocumentTitle(t("chat:page.title"))
  const suggestions = [
    t("chat:page.suggestions.formula"),
    t("chat:page.suggestions.chart"),
    t("chat:page.suggestions.svg"),
  ]
  return (
    <div className={styles.page} data-viewport-page>
      <ChatPanel headingLevel="h1" suggestions={suggestions} className={styles.panel} />
    </div>
  )
}
