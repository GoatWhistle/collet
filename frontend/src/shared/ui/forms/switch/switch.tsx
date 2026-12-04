import { clsx } from "clsx"
import type { ReactNode } from "react"
import styles from "./switch.module.css"

export interface SwitchProps {
  readonly checked: boolean
  readonly onChange: (checked: boolean) => void
  readonly label: ReactNode
  readonly hint?: ReactNode
  readonly disabled?: boolean | undefined
  readonly className?: string | undefined
}

export function Switch({ checked, onChange, label, hint, disabled, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={clsx(styles.switch, className)}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.track} data-checked={checked} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint === undefined ? null : <span className={styles.hint}>{hint}</span>}
      </span>
    </button>
  )
}
