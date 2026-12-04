import { type KeyboardEvent, useId } from "react"
import { useTranslation } from "@/shared/i18n"
import { IconButton } from "@/shared/ui"
import styles from "./plan-dialog.module.css"

export interface ComposerProps {
  readonly value: string
  readonly pending: boolean
  readonly onChange: (value: string) => void
  readonly onSend: () => void
}

export function Composer({ value, pending, onChange, onSend }: ComposerProps) {
  const { t } = useTranslation()
  const fieldId = useId()
  const empty = value.trim() === ""
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (!pending && !empty) onSend()
  }
  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault()
        if (!pending && !empty) onSend()
      }}
    >
      <label htmlFor={fieldId} className="visually-hidden">
        {t("run:dialog.label")}
      </label>
      <textarea
        id={fieldId}
        className={styles.input}
        value={value}
        rows={1}
        placeholder={t("run:dialog.placeholder")}
        enterKeyHint="send"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={keyDown}
      />
      <IconButton
        icon="send"
        tone="primary"
        type="submit"
        label={t("run:dialog.send")}
        pending={pending}
        disabled={empty || pending}
      />
    </form>
  )
}
