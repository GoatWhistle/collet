"use client"

import { motion } from "motion/react"
import { useState } from "react"
import { useReasonText, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { type Check, checkName, STATUS, statusWord } from "./check-status"
import { ChecksRing } from "./checks-ring"

export function ChecksSection({ checks }: { readonly checks: readonly Check[] }) {
  const { t } = useT()
  const why = useReasonText()
  const [hover, setHover] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)
  const active = hover ?? pinned
  const current = active === null ? undefined : checks[active]
  const pin = (index: number) => setPinned((value) => (value === index ? null : index))
  return (
    <section className="min-w-0 space-y-6">
      <h3 className="eyebrow">{t("risks.checks.title")}</h3>
      {checks.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("risks.checks.empty")}</p>
      ) : (
        <>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
            <ChecksRing checks={checks} active={active} onHover={setHover} onPin={pin} />
            <ul className="min-w-0 flex-1 space-y-0.5" onPointerLeave={() => setHover(null)}>
              {checks.map((check, index) => {
                const Icon = STATUS[check.status].icon
                return (
                  <motion.li
                    key={check.check}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.03 }}
                  >
                    <button
                      type="button"
                      aria-pressed={pinned === index}
                      onPointerEnter={() => setHover(index)}
                      onFocus={() => setHover(index)}
                      onBlur={() => setHover(null)}
                      onClick={() => pin(index)}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-9",
                        active === index ? "bg-muted" : "hover:bg-muted/50",
                      )}
                    >
                      <Icon
                        className={cn("size-4 shrink-0", STATUS[check.status].text)}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">{checkName(t, check.check)}</span>
                      {check.status !== "passed" && (
                        <span className={cn("text-sm", STATUS[check.status].text)}>
                          {t(statusWord(check.status))}
                        </span>
                      )}
                    </button>
                  </motion.li>
                )
              })}
            </ul>
          </div>
          <p
            aria-live="polite"
            className={cn(
              "min-h-10 rounded-lg px-3 py-2.5 text-sm break-words whitespace-pre-line text-muted-foreground transition-colors duration-150",
              current !== undefined && "bg-muted/30",
            )}
          >
            {current === undefined
              ? null
              : current.detail === ""
                ? t("risks.checks.noDetail")
                : why(current.detail).replaceAll("; ", "\n")}
          </p>
        </>
      )}
    </section>
  )
}
