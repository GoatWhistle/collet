import { useFormatters, useTranslation } from "@/shared/i18n"
import { Stat } from "@/shared/ui"
import type { TestPoint } from "../forecast.queries"
import styles from "./test-points.module.css"

export interface TestPointsProps {
  readonly points: readonly TestPoint[]
  readonly threshold: number
}

export function TestPoints({ points, threshold }: TestPointsProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  let truePositive = 0
  let falsePositive = 0
  let falseNegative = 0
  let trueNegative = 0
  for (const point of points) {
    const alarm = point.probability >= threshold
    if (alarm && point.label === 1) truePositive += 1
    else if (alarm) falsePositive += 1
    else if (point.label === 1) falseNegative += 1
    else trueNegative += 1
  }
  return (
    <dl className={styles.grid}>
      <Stat
        label={t("model:points.truePositive")}
        value={format.integer(truePositive)}
        hint={t("model:points.truePositiveHint")}
      />
      <Stat
        label={t("model:points.falsePositive")}
        value={format.integer(falsePositive)}
        hint={t("model:points.falsePositiveHint")}
      />
      <Stat
        label={t("model:points.falseNegative")}
        value={format.integer(falseNegative)}
        hint={t("model:points.falseNegativeHint")}
      />
      <Stat
        label={t("model:points.trueNegative")}
        value={format.integer(trueNegative)}
        hint={t("model:points.trueNegativeHint")}
      />
    </dl>
  )
}
