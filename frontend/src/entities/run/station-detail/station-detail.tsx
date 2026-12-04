import { useFormatters, useTranslation } from "@/shared/i18n"
import { StatusBadge, type StatusTone } from "@/shared/ui"
import { BlockedList } from "../blocked-list/blocked-list"
import { FlowStep } from "../flow-step/flow-step"
import type { Station } from "../route-map/stations"
import type { MachineRisk, RunReport } from "../run.types"
import styles from "./station-detail.module.css"

export interface StationDetailProps {
  readonly station: Station
  readonly task: RunReport["task"]
  readonly risk: MachineRisk | undefined
  readonly note: string | undefined
  readonly operation: string | null
  readonly onOperation: (number: string) => void
}

const RISK_TONE: Readonly<Record<string, StatusTone>> = {
  low: "success",
  medium: "warning",
  high: "danger",
}

function RiskLine({ risk }: { readonly risk: MachineRisk }) {
  const { t } = useTranslation()
  const { level } = risk
  const known = level === "low" || level === "medium" || level === "high"
  return (
    <StatusBadge
      tone={RISK_TONE[level] ?? "neutral"}
      label={t("run:station.risk", { level: known ? t(`run:risk.level.${level}`) : level })}
    />
  )
}

export function StationDetail(props: StationDetailProps) {
  const { station, task, risk, note, operation, onOperation } = props
  const { t } = useTranslation()
  const format = useFormatters()
  const size = (mm: readonly number[]) =>
    t("run:flow.size", { size: mm.map((value) => format.number(value, 0)).join(" × ") })
  if (station.kind === "blank")
    return (
      <div className={styles.detail}>
        <p className={styles.text}>{t("run:station.blankHint")}</p>
        <p className={styles.fact}>{size(task.blank_mm)}</p>
        <p className={styles.fact}>{task.material}</p>
      </div>
    )
  if (station.kind === "part")
    return (
      <div className={styles.detail}>
        <p className={styles.text}>{t("run:station.partHint")}</p>
        <p className={styles.fact}>{size(task.part_mm)}</p>
      </div>
    )
  if (station.kind === "blocked")
    return (
      <div className={styles.detail}>
        <p className={styles.text}>{t("run:station.blockedHint")}</p>
        <BlockedList operations={station.blocked} />
      </div>
    )
  return (
    <div className={styles.detail}>
      {risk === undefined ? null : <RiskLine risk={risk} />}
      {note === undefined ? null : (
        <p className={styles.text} lang="ru">
          {note}
        </p>
      )}
      <ol className={styles.operations} aria-label={t("run:station.operations")}>
        {station.steps.map((step) => (
          <li key={step.number} className={styles.operation}>
            <FlowStep step={step} pressed={operation === step.number} onSelect={onOperation} />
          </li>
        ))}
      </ol>
    </div>
  )
}
