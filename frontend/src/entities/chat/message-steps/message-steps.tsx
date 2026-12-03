import { useTranslation } from "@/shared/i18n"
import { Icon, type IconName } from "@/shared/ui"
import type { ChatStep, StepStatus } from "../chat-model"
import styles from "./message-steps.module.css"

export interface MessageStepsProps {
  readonly steps: readonly ChatStep[]
}

const STEP_ICON: Readonly<Record<StepStatus, IconName>> = {
  running: "loader",
  done: "check",
  error: "alert",
}

const STEP_STATUS_KEY = {
  running: "chat:step.running",
  done: "chat:step.done",
  error: "chat:step.error",
} as const satisfies Record<StepStatus, string>

export function MessageSteps({ steps }: MessageStepsProps) {
  const { t } = useTranslation()
  if (steps.length === 0) return null
  return (
    <ol className={styles.steps} aria-label={t("chat:step.list")}>
      {steps.map((step) => (
        <li key={step.id} className={styles.step} data-status={step.status}>
          <Icon name={STEP_ICON[step.status]} size="sm" label={t(STEP_STATUS_KEY[step.status])} />
          <span className={styles.name}>{step.name}</span>
        </li>
      ))}
    </ol>
  )
}
