"use client"

import { ArrowUpRightIcon, CogIcon, ScanSearchIcon } from "lucide-react"
import { motion } from "motion/react"
import { type MessageKey, useT } from "@/lib/i18n"
import { rise } from "../../motion"
import type { RouteStepData } from "../report"
import { RouteTimes } from "./route-times"
import type { Station } from "./stations"

const KIND_LABELS: Record<string, MessageKey> = {
  machining: "documents.route.kind.machining",
  control: "documents.route.kind.control",
}

function OperationRow({
  step,
  index,
  onOpen,
}: {
  readonly step: RouteStepData
  readonly index: number
  readonly onOpen: (step: RouteStepData) => void
}) {
  const { t } = useT()
  const elements = step.element_ids.filter((id) => id !== "*")
  return (
    <motion.li {...rise(index)} className="col-span-full grid grid-cols-subgrid">
      <button
        type="button"
        onClick={() => onOpen(step)}
        className="group col-span-full grid grid-cols-subgrid items-baseline gap-y-1 rounded-lg py-2.5 pr-3 text-left outline-none transition-colors duration-150 hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span aria-hidden="true" />
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-muted-foreground tabular-nums">{step.number}</span>
          <span className="font-medium text-pretty">{step.name}</span>
          {elements.length > 0 && (
            <span className="text-sm text-muted-foreground" title={t("documents.route.elements")}>
              {elements.join(" ")}
            </span>
          )}
          <ArrowUpRightIcon
            className="size-4 -translate-x-1 self-center text-signal-ink opacity-0 transition-[opacity,translate] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
            aria-hidden="true"
          />
        </span>
        <RouteTimes setup={step.setup_min} piece={step.piece_min} />
      </button>
    </motion.li>
  )
}

export interface RouteStationProps {
  readonly station: Station
  readonly start: number
  readonly onOpen: (step: RouteStepData) => void
}

export function RouteStation({ station, start, onOpen }: RouteStationProps) {
  const { t } = useT()
  const Icon = station.stepKind === "control" ? ScanSearchIcon : CogIcon
  const kind = KIND_LABELS[station.stepKind]
  return (
    <li className="col-span-full grid grid-cols-subgrid pt-5 first:pt-1">
      <motion.div
        {...rise(start)}
        className="col-span-full grid grid-cols-subgrid items-center pb-1"
      >
        <span className="relative z-10 flex size-9 items-center justify-center rounded-full border border-line-strong bg-surface-2 inset-shadow-bevel">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          {kind !== undefined && <span className="sr-only">{t(kind)}</span>}
        </span>
        <p className="col-[2/-1] flex min-w-0 flex-wrap items-baseline gap-x-3">
          <span className="text-subtitle">{station.machine}</span>
          <span className="text-sm text-muted-foreground">{station.workplace}</span>
        </p>
      </motion.div>
      <ol className="col-span-full grid grid-cols-subgrid">
        {station.steps.map((step, offset) => (
          <OperationRow
            key={`${step.number}-${step.operation_id}`}
            step={step}
            index={start + offset + 1}
            onOpen={onOpen}
          />
        ))}
      </ol>
    </li>
  )
}
