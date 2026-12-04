import { type MachineRisk, RiskBadge, type RunReport } from "@/entities/run"
import { useFormatters, useTranslation } from "@/shared/i18n"
import { ButtonLink, Card, DataTable, NoValue, Stat } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface ForecastSectionProps {
  readonly report: RunReport
}

const FEATURES = new Set([
  "spindle_temp_c",
  "vibration_rms_mm_s",
  "warning_count",
  "spindle_load_pct",
  "temp_mean_24h",
  "vibration_mean_24h",
  "warnings_mean_24h",
  "vibration_delta_24h",
  "temp_delta_24h",
  "days_since_failure",
  "days_since_maintenance",
  "temp_mean_12h",
  "vibration_mean_12h",
  "warnings_mean_12h",
  "vibration_min_12h",
  "warnings_min_12h",
])

export function ForecastSection({ report }: ForecastSectionProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const forecast = report.forecast
  const feature = (name: string) =>
    FEATURES.has(name) ? t(`run:feature.${name as "spindle_temp_c"}`) : name
  const usedBy = (machine: string) =>
    report.steps.filter((s) => s.machine_id === machine).map((s) => s.number)
  return (
    <>
      <Card
        title={t("run:forecast.title")}
        description={t("run:forecast.description", {
          date: format.dateTime(report.task.forecast_at),
          hours: report.task.horizon_h,
        })}
        actions={
          <ButtonLink to="/model" variant="secondary" size="compact">
            {t("run:forecast.model")}
          </ButtonLink>
        }
      >
        <dl className={styles.stats}>
          <Stat
            label={t("run:forecast.metric")}
            value={format.number(forecast.metric_value, 3)}
            hint={t("run:forecast.baseline", { value: format.number(forecast.baseline_value, 3) })}
          />
          <Stat label={t("run:forecast.version")} value={forecast.model_version} />
        </dl>
        <DataTable<MachineRisk>
          caption={t("run:forecast.title")}
          rows={forecast.risks}
          rowKey={(r) => r.machine_id}
          columns={[
            {
              key: "m",
              header: t("run:operation.machine"),
              render: (r) => r.machine_id,
              mono: true,
            },
            {
              key: "risk",
              header: t("run:operation.risk"),
              render: (r) => <RiskBadge level={r.level} probability={r.probability} />,
            },
            {
              key: "drivers",
              header: t("run:forecast.drivers"),
              render: (r) =>
                r.drivers.length > 0 ? (
                  format.list(r.drivers.map(([name]) => feature(String(name))))
                ) : (
                  <NoValue />
                ),
            },
            {
              key: "last",
              header: t("run:forecast.lastReading"),
              render: (r) =>
                r.last_reading_at === null ? <NoValue /> : format.dateTime(r.last_reading_at),
            },
            {
              key: "effect",
              header: t("run:forecast.effect"),
              render: (r) => {
                const used = usedBy(r.machine_id)
                return used.length > 0
                  ? t("run:forecast.assigned", { list: format.list(used) })
                  : t("run:forecast.notAssigned")
              },
            },
          ]}
        />
      </Card>
      {forecast.notes.length + forecast.hour_gaps.length > 0 ? (
        <Card title={t("run:forecast.notes")}>
          <ul className={styles.list} lang="ru">
            {[...forecast.hour_gaps, ...forecast.notes].map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  )
}
