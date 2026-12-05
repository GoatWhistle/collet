"use client"

import { CircleCheckIcon } from "lucide-react"
import { useReasonText, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { checkDetail } from "./check-detail"
import { checkName, STATUS, statusWord } from "./check-status"
import { repairLines } from "./repair-lines"
import type { RunReport } from "./report"

export function ChecksSection({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const why = useReasonText()
  const checks = report.checks
  const issues = checks.filter((check) => check.status !== "passed")
  return (
    <section className="grid gap-3">
      <h2 className="text-title">{t("risks.checks.title")}</h2>
      {checks.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("risks.checks.empty")}</p>
      ) : (
        <>
          <p className="flex items-center gap-2">
            <CircleCheckIcon className="size-4 text-success" aria-hidden="true" />
            {t("risks.checks.summary", {
              passed: checks.length - issues.length,
              total: checks.length,
            })}
          </p>
          <ul className="grid gap-4">
            {issues.map((check) => {
              const Icon = STATUS[check.status].icon
              const repaired = repairLines(report, check.check, t, why)
              const lines =
                repaired.length > 0
                  ? repaired
                  : check.details.length === 0
                    ? []
                    : [
                        checkDetail(
                          report,
                          check.details.map((item) => item.text).join("; "),
                          t,
                          why,
                        ),
                      ]
              return (
                <li key={check.check} className="grid gap-1">
                  <p className="flex items-center gap-2">
                    <Icon
                      className={cn("size-4 shrink-0", STATUS[check.status].text)}
                      aria-hidden="true"
                    />
                    {checkName(t, check.check)}
                    <span className={cn("text-sm", STATUS[check.status].text)}>
                      {t(statusWord(check.status))}
                    </span>
                  </p>
                  {lines.map((line) => (
                    <p key={line} className="pl-6 text-sm text-pretty text-muted-foreground">
                      {line}
                    </p>
                  ))}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
