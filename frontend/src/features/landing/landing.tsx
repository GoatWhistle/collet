"use client"

import { motion } from "motion/react"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { CncStage } from "./cnc-stage"
import { NewRunSlot } from "./new-run-slot"
import { RunHistory } from "./run-history"

const EASE = [0.22, 1, 0.36, 1] as const

export function Landing() {
  const { t } = useT()
  useDocumentTitle(null)
  return (
    <div className="grid flex-1 lg:h-[calc(100svh-var(--header-height))] lg:min-h-0 lg:flex-none lg:grid-cols-[minmax(0,1fr)_420px] lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_460px]">
      <section className="relative h-[58svh] min-h-80 overflow-hidden bg-linear-to-b from-canvas from-35% to-surface-4 lg:h-auto lg:min-h-0 dark:bg-none">
        <CncStage />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-canvas via-canvas/85 to-transparent md:hidden" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: EASE }}
          className="pointer-events-none absolute right-5 bottom-7 left-5 max-w-xl md:top-10 md:bottom-auto md:left-10"
        >
          <h1 className="text-display text-balance">{t("home.title")}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground md:text-base">
            {t("home.lead")}
          </p>
        </motion.div>
      </section>
      <aside className="flex min-h-0 flex-col border-line bg-sunken/55 px-4 py-4 md:px-5 lg:border-l lg:py-5">
        <nav aria-label={t("home.history")} className="flex min-h-0 flex-1 flex-col gap-2">
          <NewRunSlot />
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [--fade:1rem] lg:-mx-2 lg:mask-fade-y lg:px-2 lg:py-3">
            <RunHistory />
          </div>
        </nav>
      </aside>
    </div>
  )
}
