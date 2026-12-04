import type { RunReport } from "@/entities/run"
import { useTranslation } from "@/shared/i18n"
import { Card, EmptyState } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface TraceSectionProps {
  readonly report: RunReport
}

const STAGES = new Set([
  "step_model",
  "requirement",
  "route",
  "forecast",
  "transition",
  "control",
  "document",
])

export function TraceSection({ report }: TraceSectionProps) {
  const { t } = useTranslation()
  const stage = (name: string) =>
    STAGES.has(name) ? t(`run:trace.stage.${name as "route"}`) : name
  return (
    <Card title={t("run:trace.title")} description={t("run:trace.description")}>
      {report.trace.length === 0 ? (
        <EmptyState icon="empty" title={t("run:trace.empty")} />
      ) : (
        <ol className={styles.trace}>
          {report.trace.map((link, index) => (
            <li key={`${link.stage}${link.source}${link.value}`} className={styles.traceItem}>
              <span className={styles.traceIndex}>{index + 1}</span>
              <span className={styles.fileName}>{stage(link.stage)}</span>
              <span className={styles.evidence}>{link.source}</span>
              <span lang="ru">{link.value}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}
