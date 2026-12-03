import { clsx } from "clsx"
import { type KeyboardEvent, type ReactNode, type Ref, useId } from "react"
import { useTranslation } from "@/shared/i18n"
import { IconButton } from "@/shared/ui"
import styles from "./composer.module.css"

export interface ComposerProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly onSend: () => void
  readonly onStop: () => void
  readonly pending: boolean
  readonly locked?: boolean
  readonly live?: boolean
  readonly placeholder?: string | undefined
  readonly tools?: ReactNode
  readonly problem?: ReactNode
  readonly fieldRef?: Ref<HTMLTextAreaElement> | undefined
  readonly className?: string | undefined
}

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  pending,
  locked = false,
  live = false,
  placeholder,
  tools,
  problem,
  fieldRef,
  className,
}: ComposerProps) {
  const { t } = useTranslation()
  const fieldId = useId()
  const empty = value.trim() === ""
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (!pending && !locked && !empty) onSend()
  }
  return (
    <form
      className={clsx(styles.composer, className)}
      data-live={live}
      data-locked={locked}
      onSubmit={(event) => {
        event.preventDefault()
        if (!pending && !locked && !empty) onSend()
      }}
    >
      <label htmlFor={fieldId} className="visually-hidden">
        {t("chat:composer.label")}
      </label>
      <div className={styles.field}>
        <textarea
          id={fieldId}
          ref={fieldRef}
          className={styles.input}
          value={value}
          rows={1}
          readOnly={locked}
          placeholder={placeholder ?? t("chat:composer.placeholder")}
          enterKeyHint="send"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={keyDown}
        />
        <div className={styles.tools}>
          {tools}
          {locked ? null : pending ? (
            <IconButton
              icon="stop"
              tone="primary"
              label={t("chat:composer.stop")}
              onClick={onStop}
            />
          ) : (
            <IconButton
              icon="send"
              tone="primary"
              type="submit"
              label={t("chat:composer.send")}
              disabled={empty}
            />
          )}
        </div>
      </div>
      {problem}
    </form>
  )
}
