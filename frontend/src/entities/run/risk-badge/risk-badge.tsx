import { useFormatters, useTranslation } from "@/shared/i18n"
import { StatusBadge, type StatusTone } from "@/shared/ui"

export interface RiskBadgeProps {
  readonly level: string
  readonly probability: number
}

const TONE: Readonly<Record<string, StatusTone>> = {
  low: "success",
  medium: "warning",
  high: "danger",
}

export function RiskBadge({ level, probability }: RiskBadgeProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const known = level === "low" || level === "medium" || level === "high"
  const label = known ? t(`run:risk.level.${level}`) : level
  return (
    <StatusBadge
      tone={TONE[level] ?? "neutral"}
      label={t("run:risk.badge", { level: label, value: format.number(probability, 2) })}
    />
  )
}
