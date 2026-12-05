"use client"

import { formatDate, formatDateTime, formatNumber, type MessageKey, useT } from "@/lib/i18n"
import type { RunReport } from "./report"

const MODELS: Record<string, MessageKey> = {
  logreg: "risks.model.logreg",
  baseline: "risks.model.baseline",
}

export function ModelLine({ report }: { readonly report: RunReport }) {
  const { t, locale } = useT()
  const forecast = report.forecast
  const first = forecast.risks[0]
  const [from = "", to = ""] = forecast.test_period.split("/")
  const kind = MODELS[forecast.model_version.split("-")[0] ?? ""]
  return (
    <div className="grid gap-1">
      {first !== undefined && (
        <p className="text-title">
          {t("risks.moment", {
            date: formatDateTime(locale, first.computed_at),
            hours: String(first.horizon_h),
          })}
        </p>
      )}
      <p className="text-pretty text-muted-foreground tabular-nums">
        {[
          kind === undefined ? forecast.model_version : t(kind),
          t("risks.model.data"),
          from !== "" &&
            t("risks.model.check", {
              from: formatDate(locale, from),
              to: formatDate(locale, to),
              metric: forecast.metric_name.replace("_", "-").toUpperCase(),
              value: formatNumber(locale, forecast.metric_value, 2, true),
              baseline: formatNumber(locale, forecast.baseline_value, 2, true),
            }),
        ]
          .filter((part) => part !== false)
          .join(" · ")}
      </p>
    </div>
  )
}
