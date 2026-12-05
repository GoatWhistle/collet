"use client"

import { TruckIcon } from "lucide-react"
import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { rise } from "../../motion"
import type { RouteStepData } from "../report"
import { RouteTimes } from "./route-times"

export interface RouteMoveProps {
  readonly step: RouteStepData
  readonly index: number
  readonly onOpen: (step: RouteStepData) => void
}

export function RouteMove({ step, index, onOpen }: RouteMoveProps) {
  const { t } = useT()
  return (
    <motion.li {...rise(index)} className="col-span-full grid grid-cols-subgrid pt-4">
      <button
        type="button"
        onClick={() => onOpen(step)}
        className="col-span-full grid grid-cols-subgrid items-center gap-y-1 rounded-lg py-1.5 pr-3 text-left text-sm text-muted-foreground outline-none transition-colors duration-150 hover:bg-surface-2 hover:text-foreground focus-visible:bg-surface-2 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="relative z-10 flex size-9 items-center justify-center">
          <span className="flex size-7 items-center justify-center rounded-full border border-line bg-canvas">
            <TruckIcon className="size-3.5" aria-hidden="true" />
            <span className="sr-only">{t("documents.route.kind.transport")}</span>
          </span>
        </span>
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <span className="tabular-nums">{step.number}</span>
          <span>{step.name}</span>
          <span>{step.machine_id}</span>
        </span>
        <RouteTimes setup={step.setup_min} piece={step.piece_min} />
      </button>
    </motion.li>
  )
}
