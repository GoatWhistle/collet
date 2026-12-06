"use client"

import { formatDate, formatNumber, type MessageKey, useT } from "@/lib/i18n"
import type { RunReport } from "./report"

const MODELS: Record<string, MessageKey> = {
  ims: "risks.model.ims",
  logreg: "risks.model.logreg",
  baseline: "risks.model.baseline",
}

export function ModelLine({ report }: { readonly report: RunReport }) {
  const { t, locale } = useT()
  const forecast = report.forecast
  const [from = "", to = ""] = forecast.test_period.split("/")
  const family = forecast.model_version.split("-")[0] ?? ""
  const kind = MODELS[family]
  const real = family === "ims"
  return (
    <div className="grid gap-1 text-sm text-pretty text-muted-foreground">
      <p>
        {t(real ? "risks.model.dataReal" : "risks.model.data", {
          kind: kind === undefined ? forecast.model_version : t(kind),
        })}
      </p>
      {from !== "" && (
        <p className="tabular-nums">
          {t(real ? "risks.model.checkReal" : "risks.model.check", {
            from: formatDate(locale, from),
            to: formatDate(locale, to),
            metric: forecast.metric_name.replace("_", "-").toUpperCase(),
            value: formatNumber(locale, forecast.metric_value, 2, true),
            baseline: formatNumber(locale, forecast.baseline_value, 2, true),
          })}
        </p>
      )}
      {forecast.day_ahead_pr_auc != null && (
        <p className="tabular-nums">
          {t("risks.model.dayAhead", {
            metric: forecast.metric_name.replace("_", "-").toUpperCase(),
            value: formatNumber(locale, forecast.day_ahead_pr_auc, 2, true),
            prevalence: formatNumber(locale, forecast.day_ahead_prevalence ?? 0, 2, true),
            schedule: formatNumber(locale, forecast.day_ahead_schedule_pr_auc ?? 0, 2, true),
          })}
        </p>
      )}
      {forecast.day_ahead_precision != null && forecast.day_ahead_recall != null && (
        <p className="tabular-nums">
          {t("risks.model.dayAheadAlarms", {
            precision: formatNumber(locale, forecast.day_ahead_precision, 2, true),
            recall: formatNumber(locale, forecast.day_ahead_recall, 2, true),
            warned: forecast.day_ahead_failures_warned ?? 0,
            total: forecast.day_ahead_failures_total ?? 0,
            falseAlarms: formatNumber(locale, forecast.day_ahead_false_alarm_rate ?? 0, 2, true),
          })}
        </p>
      )}
    </div>
  )
}
