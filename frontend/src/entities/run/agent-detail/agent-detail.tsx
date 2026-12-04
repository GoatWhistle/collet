import { useFormatters, useTranslation } from "@/shared/i18n"
import { Stat } from "@/shared/ui"
import { artifactLabel, metricLabel } from "../agent-graph/agent-text"
import type { AgentStep } from "../run.types"
import styles from "./agent-detail.module.css"

export interface AgentDetailProps {
  readonly steps: readonly AgentStep[]
}

export function AgentDetail({ steps }: AgentDetailProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  return (
    <div className={styles.detail}>
      {steps.map((step) => (
        <section key={step.iteration} className={styles.iteration}>
          <p className={styles.heading}>
            {t("run:agents.iteration", { number: step.iteration })}
            <span>{t("run:agents.duration", { value: format.integer(step.duration_ms) })}</span>
          </p>
          <dl className={styles.metrics}>
            {step.metrics.map(([key, value]) => (
              <Stat key={key} label={metricLabel(t, key ?? "")} value={value} />
            ))}
          </dl>
          <div className={styles.flow}>
            <p className={styles.label}>{t("run:agents.consumed")}</p>
            <ul className={styles.tags}>
              {step.consumed.map((item) => (
                <li key={item}>{artifactLabel(t, item)}</li>
              ))}
            </ul>
            <p className={styles.label}>{t("run:agents.handoff")}</p>
            <ul className={styles.tags}>
              {step.handoff.map((item) => (
                <li key={item}>{artifactLabel(t, item)}</li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  )
}
