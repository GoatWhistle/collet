import { clsx } from "clsx"
import type { ReactNode } from "react"
import styles from "./stat.module.css"

export interface StatProps {
  readonly label: string
  readonly value: ReactNode
  readonly hint?: ReactNode
  readonly className?: string | undefined
}

export function Stat({ label, value, hint, className }: StatProps) {
  return (
    <div className={clsx(styles.stat, className)}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {hint === undefined ? null : <dd className={styles.hint}>{hint}</dd>}
    </div>
  )
}
