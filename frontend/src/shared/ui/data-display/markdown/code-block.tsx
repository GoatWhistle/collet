import { useClipboard } from "../../../hooks"
import { useTranslation } from "../../../i18n"
import { ScrollArea } from "../../layout/scroll-area/scroll-area"
import { IconButton } from "../../primitives/icon-button/icon-button"
import styles from "./code-block.module.css"

export interface CodeBlockProps {
  readonly source: string
  readonly language: string
}

export function CodeBlock({ source, language }: CodeBlockProps) {
  const { t } = useTranslation()
  const clipboard = useClipboard()
  const label = {
    idle: t("common:code.copy"),
    copied: t("common:code.copied"),
    failed: t("common:code.copyFailed"),
  }[clipboard.state]
  return (
    <div className={styles.block}>
      <div className={styles.head}>
        <span className={styles.language}>{language}</span>
        <IconButton
          icon={clipboard.state === "copied" ? "check" : "copy"}
          label={label}
          onClick={() => clipboard.copy(source)}
        />
        <span className="visually-hidden" aria-live="polite">
          {clipboard.state === "idle" ? "" : label}
        </span>
      </div>
      <ScrollArea axis="inline" tabIndex={0} aria-label={t("common:code.region")}>
        <pre className={styles.pre}>
          <code>{source}</code>
        </pre>
      </ScrollArea>
    </div>
  )
}
