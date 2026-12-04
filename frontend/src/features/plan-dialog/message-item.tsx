import type { PlanMessage } from "@/entities/run"
import { useFormatters, useTranslation } from "@/shared/i18n"
import { ButtonLink, StatusBadge, type StatusTone } from "@/shared/ui"
import styles from "./plan-dialog.module.css"

export interface MessageItemProps {
  readonly message: PlanMessage
  readonly currentRunId: string
}

const OUTCOME_TONE: Readonly<Record<"applied" | "rejected" | "unused", StatusTone>> = {
  applied: "success",
  rejected: "danger",
  unused: "neutral",
}

export function MessageItem({ message, currentRunId }: MessageItemProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const payload = message.payload
  const revision = payload.result_run_id
  const outgoing = message.role === "engineer"
  return (
    <li className={outgoing ? styles.outgoing : styles.incoming}>
      <div className={styles.bubble} lang="ru">
        {message.body}
      </div>
      {payload.outcomes.length > 0 ? (
        <ul className={styles.outcomes}>
          {payload.outcomes.map((outcome) => (
            <li key={`${outcome.text}-${outcome.status}`} className={styles.outcome}>
              <StatusBadge
                tone={OUTCOME_TONE[outcome.status]}
                label={t(`run:dialog.outcome.${outcome.status}`)}
              />
              <span lang="ru">{outcome.text}</span>
              {outcome.reason === "" ? null : (
                <code className={styles.reason}>{outcome.reason}</code>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      <span className={styles.meta}>
        {outgoing
          ? t("run:dialog.metaEngineer", { time: format.dateTime(message.created_at) })
          : t("run:dialog.metaAgent", {
              time: format.dateTime(message.created_at),
              name: payload.interpreter ?? "rules",
            })}
      </span>
      {revision === null || revision === currentRunId ? null : (
        <ButtonLink to={`/runs/${revision}`} variant="secondary" size="compact" icon="next">
          {t("run:dialog.openRevision")}
        </ButtonLink>
      )}
    </li>
  )
}
