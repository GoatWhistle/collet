import { useFormatters, useTranslation } from "@/shared/i18n"
import { type DataColumn, DataTable, StatusBadge } from "@/shared/ui"
import type { ModelWeight } from "../forecast.queries"

export interface WeightsTableProps {
  readonly weights: readonly ModelWeight[]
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

export function WeightsTable({ weights }: WeightsTableProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const sorted = [...weights].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
  const columns: readonly DataColumn<ModelWeight>[] = [
    {
      key: "feature",
      header: t("model:weights.feature"),
      render: (row) =>
        FEATURES.has(row.feature)
          ? t(`model:feature.${row.feature}` as "model:feature.spindle_temp_c")
          : row.feature,
    },
    { key: "code", header: t("model:weights.code"), mono: true, render: (row) => row.feature },
    {
      key: "weight",
      header: t("model:weights.weight"),
      numeric: true,
      render: (row) => format.number(row.weight, 3),
    },
    {
      key: "effect",
      header: t("model:weights.effect"),
      render: (row) =>
        row.weight >= 0 ? (
          <StatusBadge tone="warning" icon="alert" label={t("model:weights.raises")} />
        ) : (
          <StatusBadge tone="success" label={t("model:weights.lowers")} />
        ),
    },
    {
      key: "mean",
      header: t("model:weights.mean"),
      numeric: true,
      render: (row) => format.number(row.mean, 2),
    },
    {
      key: "scale",
      header: t("model:weights.scale"),
      numeric: true,
      render: (row) => format.number(row.scale, 2),
    },
  ]
  return (
    <DataTable
      caption={t("model:weights.title")}
      columns={columns}
      rows={sorted}
      rowKey={(row) => row.feature}
    />
  )
}
