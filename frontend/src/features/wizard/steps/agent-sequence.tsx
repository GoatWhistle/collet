"use client"

import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const AGENTS = [
  "requirements",
  "geometry",
  "forecast",
  "route",
  "transitions",
  "verification",
] as const

const BEAT = 850

export function AgentSequence() {
  const { t } = useT()
  const [active, setActive] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % AGENTS.length), BEAT)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="grid gap-6"
      role="status"
      aria-live="polite"
    >
      <p className="text-sm text-muted-foreground">{t("wizard.launch.building")}</p>
      <ol className="grid gap-1" aria-hidden="true">
        {AGENTS.map((agent, index) => {
          const on = index === active
          return (
            <motion.li
              key={agent}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: on ? 1 : 0.38, x: on ? 6 : 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1], delay: 0 }}
              className="flex h-10 items-center gap-3"
            >
              <span className="relative grid size-2.5 place-items-center">
                {on && (
                  <motion.span
                    layoutId="agent-pulse"
                    className="absolute inset-0 rounded-full bg-signal"
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                <span
                  className={cn(
                    "size-1.5 rounded-full bg-muted-foreground transition-opacity",
                    on && "opacity-0",
                  )}
                />
                {on && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-signal/60 motion-reduce:hidden" />
                )}
              </span>
              <span
                className={cn("text-lg tracking-tight transition-colors", on && "text-foreground")}
              >
                {t(`wizard.launch.agents.${agent}`)}
              </span>
            </motion.li>
          )
        })}
      </ol>
    </motion.div>
  )
}
