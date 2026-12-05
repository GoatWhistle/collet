"use client"

import { ArrowRightIcon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { CncStage } from "./cnc-stage"
import { RunHistory } from "./run-history"

const EASE = [0.22, 1, 0.36, 1] as const

export function Landing() {
  const { t } = useT()
  useDocumentTitle(null)
  return (
    <div className="grid flex-1 lg:h-[calc(100svh-var(--header-height))] lg:min-h-0 lg:flex-none lg:grid-cols-[minmax(0,1fr)_420px] lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_460px]">
      <section className="registration relative h-[58svh] min-h-80 overflow-hidden [--registration-inset:14px] [--registration-size:14px] lg:h-auto lg:min-h-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_42%_38%,color-mix(in_oklch,var(--signal)_9%,transparent),transparent_62%)]" />
        <CncStage />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-canvas via-canvas/75 to-transparent" />
        <div className="ruler-x pointer-events-none absolute inset-x-6 bottom-4 opacity-70 max-md:hidden" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: EASE }}
          className="pointer-events-none absolute bottom-7 left-5 max-w-xl md:bottom-12 md:left-10"
        >
          <h1 className="text-display text-balance">{t("home.title")}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground md:text-base">
            {t("home.lead")}
          </p>
        </motion.div>
      </section>
      <aside className="flex min-h-0 flex-col gap-5 border-line bg-sunken/55 px-4 py-5 md:px-5 lg:border-l lg:inset-shadow-bevel lg:py-6">
        <Button
          asChild
          size="lg"
          className="h-13 shrink-0 justify-between rounded-lg px-5 text-base md:h-13"
        >
          <Link href="/runs/new">
            {t("home.start")}
            <ArrowRightIcon className="size-5 transition-transform duration-(--duration-base) ease-out-quint group-hover/button:translate-x-0.5" />
          </Link>
        </Button>
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex shrink-0 items-center gap-3 px-1">
            <h2 className="eyebrow">{t("home.history")}</h2>
            <span className="dimension flex-1" aria-hidden="true" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [--fade:1rem] lg:-mx-2 lg:mask-fade-y lg:px-2 lg:py-3">
            <RunHistory />
          </div>
        </div>
      </aside>
    </div>
  )
}
