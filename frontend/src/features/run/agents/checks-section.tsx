"use client"

import { CircleCheckIcon } from "lucide-react"
import { useReasonText, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { type Check, checkName, STATUS, statusWord } from "./check-status"

export function ChecksSection({ checks }: { readonly checks: readonly Check[] }) {
  const { t } = useT()
  const why = useReasonText()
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
          <ul className="grid gap-3">
            {issues.map((check) => {
              const Icon = STATUS[check.status].icon
              return (
                <li key={check.check} className="grid gap-0.5">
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
                  {check.detail !== "" && (
                    <p className="pl-6 text-sm text-pretty text-muted-foreground">
                      {why(check.detail).replaceAll("; ", ", ")}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
