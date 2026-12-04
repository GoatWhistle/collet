import { INTL_LOCALE, useFormatters, useLocale, useTranslation } from "@/shared/i18n"
import { Chart, type ChartRow, type ChartSpec, NoValue, StatusBadge } from "@/shared/ui"
import type { MachineEvent, MachineReading } from "../forecast.queries"
import styles from "./readings-charts.module.css"

export interface ReadingsChartsProps {
  readonly readings: readonly MachineReading[]
  readonly events: readonly MachineEvent[]
}

const MAX_ROWS = 480

function sample(readings: readonly MachineReading[]): readonly MachineReading[] {
  const stride = Math.max(1, Math.ceil(readings.length / MAX_ROWS))
  return readings.filter((_, index) => index % stride === 0)
}

const EVENT_TYPES = new Set(["FAILURE", "PLANNED_MAINT", "OTHER_STOP"])

export function ReadingsCharts({ readings, events }: ReadingsChartsProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const { locale } = useLocale()
  const stamp = new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
  const time = t("model:readings.time")
  const vibration = t("model:readings.vibration")
  const temperature = t("model:readings.temperature")
  const rows: ChartRow[] = sample(readings).map((reading) => ({
    [time]: stamp.format(new Date(reading.taken_at)),
    [vibration]: reading.vibration_rms_mm_s,
    [temperature]: reading.spindle_temp_c,
  }))
  const spec = (key: string, unit: string): ChartSpec => ({
    type: "line",
    title: key,
    x: time,
    y: [key],
    unit,
    data: rows,
  })
  return (
    <div className={styles.readings}>
      <div className={styles.charts}>
        <Chart spec={spec(vibration, t("model:readings.vibrationUnit"))} />
        <Chart spec={spec(temperature, t("model:readings.temperatureUnit"))} />
      </div>
      <div className={styles.events}>
        <p className={styles.label}>{t("model:readings.events")}</p>
        {events.length === 0 ? (
          <NoValue />
        ) : (
          <ul className={styles.list}>
            {events.map((event) => (
              <li key={event.event_id} className={styles.event}>
                <StatusBadge
                  tone={event.event_type === "FAILURE" ? "danger" : "neutral"}
                  label={
                    EVENT_TYPES.has(event.event_type)
                      ? t(`model:event.${event.event_type}` as "model:event.FAILURE")
                      : event.event_type
                  }
                />
                <span>
                  {t("model:readings.interval", {
                    start: format.dateTime(event.started_at),
                    end: format.time(event.ended_at),
                  })}
                </span>
                <span className={styles.cause}>{event.cause_code}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
