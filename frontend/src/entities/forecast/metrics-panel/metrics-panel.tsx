import { useFormatters, useTranslation } from "@/shared/i18n"
import { Stat } from "@/shared/ui"
import type { ModelMetrics } from "../forecast.queries"
import styles from "./metrics-panel.module.css"

export interface MetricsPanelProps {
  readonly metrics: ModelMetrics
}

function usePeriod(): (period: string) => string {
  const { t } = useTranslation()
  const format = useFormatters()
  return (period) => {
    const [start = "", end = ""] = period.split("/")
    return t("model:metrics.period", { start: format.dateTime(start), end: format.dateTime(end) })
  }
}

export function MetricsPanel({ metrics }: MetricsPanelProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const period = usePeriod()
  const ratio = (value: number) => format.number(value, 3)
  const lift = metrics.metric_value - metrics.baseline_value
  return (
    <dl className={styles.grid}>
      <Stat
        label={t("model:metrics.prAuc")}
        value={ratio(metrics.metric_value)}
        hint={t("model:metrics.prAucHint", { lift: format.number(lift, 3) })}
      />
      <Stat
        label={t("model:metrics.baseline")}
        value={ratio(metrics.baseline_value)}
        hint={t("model:metrics.baselineHint")}
      />
      <Stat
        label={t("model:metrics.rocAuc")}
        value={ratio(metrics.roc_auc)}
        hint={t("model:metrics.rocAucHint")}
      />
      <Stat
        label={t("model:metrics.precision", { threshold: format.number(metrics.threshold, 2) })}
        value={format.percent(metrics.precision_at_threshold, 1)}
        hint={t("model:metrics.precisionHint")}
      />
      <Stat
        label={t("model:metrics.recall", { threshold: format.number(metrics.threshold, 2) })}
        value={format.percent(metrics.recall_at_threshold, 1)}
        hint={t("model:metrics.recallHint")}
      />
      <Stat
        label={t("model:metrics.train")}
        value={t("model:metrics.windows", {
          size: format.integer(metrics.train_size),
          positive: format.integer(metrics.train_positive),
        })}
        hint={period(metrics.train_period)}
      />
      <Stat
        label={t("model:metrics.test")}
        value={t("model:metrics.windows", {
          size: format.integer(metrics.test_size),
          positive: format.integer(metrics.test_positive),
        })}
        hint={period(metrics.test_period)}
      />
    </dl>
  )
}
