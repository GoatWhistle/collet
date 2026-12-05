"use client"

import { ArrowRightIcon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { CncStage } from "./cnc-stage"
import { RunHistory } from "./run-history"

export function Landing() {
  const { t } = useT()
  useDocumentTitle(null)
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_480px]">
      <section className="relative h-[58svh] min-h-80 overflow-hidden lg:h-[calc(100svh-3.5rem)]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_40%_40%,color-mix(in_oklch,var(--signal)_8%,transparent),transparent_60%)]" />
        <CncStage />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background via-background/70 to-transparent" />
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute bottom-6 left-4 max-w-md md:left-8 md:bottom-10"
        >
          <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
            {t("home.title")}
          </h1>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground text-pretty">
            {t("home.lead")}
          </p>
        </motion.div>
      </section>
      <aside className="flex flex-col gap-6 border-border/60 px-4 py-6 md:px-6 lg:max-h-[calc(100svh-3.5rem)] lg:border-l lg:py-8">
        <Button asChild size="lg" className="h-12 justify-between rounded-xl px-4 text-base">
          <Link href="/runs/new">
            {t("home.start")}
            <ArrowRightIcon />
          </Link>
        </Button>
        <div className="grid min-h-0 gap-3">
          <h2 className="px-3 text-sm font-medium text-muted-foreground">{t("home.history")}</h2>
          <div className="min-h-0 overflow-y-auto lg:-mx-1 lg:px-1">
            <RunHistory />
          </div>
        </div>
      </aside>
    </div>
  )
}
