import { useTranslation } from "@/shared/i18n"
import { StatusBadge, type StatusTone } from "@/shared/ui"
import type { CheckResult } from "../run.types"
import styles from "./check-list.module.css"

export interface CheckListProps {
  readonly checks: readonly CheckResult[]
}

const TONE: Readonly<Record<CheckResult["status"], StatusTone>> = {
  passed: "success",
  repaired: "accent",
  warning: "warning",
  failed: "danger",
}

export function CheckList({ checks }: CheckListProps) {
  const { t } = useTranslation()
  return (
    <ul className={styles.list}>
      {checks.map((check) => (
        <li key={check.check} className={styles.item}>
          <span className={styles.name}>
            {t(`run:checks.names.${check.check}` as "run:checks.names.assignment")}
          </span>
          <StatusBadge tone={TONE[check.status]} label={t(`run:checks.status.${check.status}`)} />
          {check.detail === "" ? null : <code className={styles.detail}>{check.detail}</code>}
        </li>
      ))}
    </ul>
  )
}
