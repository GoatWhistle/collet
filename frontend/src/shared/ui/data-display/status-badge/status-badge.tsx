import { clsx } from "clsx"
import { Icon, type IconName } from "../../primitives/icon/icon"
import styles from "./status-badge.module.css"

export type StatusTone = "success" | "warning" | "danger" | "neutral" | "accent"

export interface StatusBadgeProps {
  readonly tone: StatusTone
  readonly label: string
  readonly icon?: IconName | undefined
  readonly className?: string | undefined
}

const TONE_CLASS: Readonly<Record<StatusTone, string | undefined>> = {
  success: styles.success,
  warning: styles.warning,
  danger: styles.danger,
  neutral: styles.neutral,
  accent: styles.accent,
}

const TONE_ICON: Readonly<Record<StatusTone, IconName>> = {
  success: "success",
  warning: "alert",
  danger: "blocked",
  neutral: "dot",
  accent: "dot",
}

export function StatusBadge({ tone, label, icon, className }: StatusBadgeProps) {
  return (
    <span className={clsx(styles.badge, TONE_CLASS[tone], className)}>
      <Icon name={icon ?? TONE_ICON[tone]} size="sm" />
      <span>{label}</span>
    </span>
  )
}
