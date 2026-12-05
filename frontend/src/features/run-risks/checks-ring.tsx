"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { type Check, checkName, STATUS, statusWord } from "./check-status"

const SIZE = 200
const RADIUS = 82
const GAP = 4

function polar(angle: number): string {
  const rad = ((angle - 90) * Math.PI) / 180
  return `${SIZE / 2 + RADIUS * Math.cos(rad)} ${SIZE / 2 + RADIUS * Math.sin(rad)}`
}

function arc(start: number, end: number): string {
  return `M ${polar(start)} A ${RADIUS} ${RADIUS} 0 ${end - start > 180 ? 1 : 0} 1 ${polar(end)}`
}

export interface ChecksRingProps {
  readonly checks: readonly Check[]
  readonly active: number | null
  readonly onHover: (index: number | null) => void
  readonly onPin: (index: number) => void
}

export function ChecksRing({ checks, active, onHover, onPin }: ChecksRingProps) {
  const { t } = useT()
  const span = 360 / checks.length
  const passed = checks.filter((check) => check.status === "passed").length
  const current = active === null ? null : checks[active]
  return (
    <div className="relative mx-auto size-48 shrink-0 sm:mx-0">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="size-full"
        aria-hidden="true"
        onPointerLeave={() => onHover(null)}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          className="fill-none stroke-muted"
          strokeWidth={14}
        />
        {checks.map((check, index) => {
          const start = index * span + GAP / 2
          const end = (index + 1) * span - GAP / 2
          const dim = active !== null && active !== index
          return (
            <motion.path
              key={check.check}
              d={arc(start, end)}
              className={cn(
                "fill-none outline-none transition-[opacity,stroke-width] duration-200",
                STATUS[check.status].stroke,
                dim && "opacity-30",
              )}
              strokeWidth={active === index ? 20 : 14}
              strokeLinecap="butt"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.28, ease: "easeOut", delay: 0.1 + index * 0.05 }}
              onPointerEnter={() => onHover(index)}
              onClick={() => onPin(index)}
            />
          )
        })}
      </svg>
      <div className="pointer-events-none absolute inset-10 flex flex-col items-center justify-center text-center">
        {current === null || current === undefined ? (
          <>
            <span className="text-2xl font-light whitespace-nowrap tabular-nums">
              {t("risks.checks.summary", { passed, total: checks.length })}
            </span>
            <span className="mt-1 text-xs text-balance text-muted-foreground">
              {t("risks.checks.summaryHint")}
            </span>
          </>
        ) : (
          <>
            <span className={cn("text-sm font-medium", STATUS[current.status].text)}>
              {t(statusWord(current.status))}
            </span>
            <span className="mt-1 text-xs text-balance">{checkName(t, current.check)}</span>
          </>
        )}
      </div>
    </div>
  )
}
