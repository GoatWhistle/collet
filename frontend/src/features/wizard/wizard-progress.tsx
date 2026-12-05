"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { STEPS } from "./use-wizard"

export interface WizardProgressProps {
  readonly step: number
  readonly furthest: number
  readonly locked: boolean
  readonly onGo: (step: number) => void
}

export function WizardProgress({ step, furthest, locked, onGo }: WizardProgressProps) {
  const { t } = useT()
  return (
    <nav aria-label={t("wizard.nav.progress")}>
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((id, index) => {
          const reachable = index <= furthest && !locked
          const current = index === step
          return (
            <li key={id}>
              <button
                type="button"
                disabled={!reachable}
                aria-current={current ? "step" : undefined}
                onClick={() => onGo(index)}
                className={cn(
                  "group grid w-full min-h-11 content-start gap-2 rounded-md pt-2 text-left outline-none",
                  "focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default",
                )}
              >
                <span className="relative block h-0.5 overflow-hidden rounded-full bg-line-strong">
                  <motion.span
                    className="absolute inset-0 origin-left rounded-full bg-signal shadow-[0_0_10px_var(--signal)]"
                    initial={false}
                    animate={{
                      scaleX: index < step ? 1 : current ? 0.5 : 0,
                      opacity: index <= step ? 1 : 0,
                    }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
                <span
                  className={cn(
                    "truncate text-xs transition-colors duration-200",
                    current ? "text-foreground" : "text-muted-foreground",
                    reachable && !current && "group-hover:text-foreground",
                  )}
                >
                  {t(`wizard.steps.${id}`)}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
