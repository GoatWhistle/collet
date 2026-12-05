"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { BlockedList } from "../blocked-list"
import { EASE_OUT } from "../motion"
import { QuietEmpty } from "../pending-documents"
import type { RunReport } from "../report"
import { RouteMove } from "./route-move"
import { RouteStation } from "./route-station"
import { RouteTimes } from "./route-times"
import { routeItems } from "./stations"

const GRID =
  "grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[2.25rem_minmax(0,1fr)_5.5rem_5.5rem]"

export function RouteCard({
  report,
  onOpen,
}: {
  readonly report: RunReport
  readonly onOpen: (number: string) => void
}) {
  const { t } = useT()
  const setup = report.steps.reduce((sum, step) => sum + step.setup_min, 0)
  const piece = report.steps.reduce((sum, step) => sum + step.piece_min, 0)
  const items = routeItems(report.steps)
  let index = 0
  return (
    <div className="space-y-8">
      {report.steps.length === 0 ? (
        <QuietEmpty text={t("documents.route.empty")} />
      ) : (
        <div className="max-w-5xl">
          <div
            className={`${GRID} hidden border-b border-line pb-3 text-sm text-muted-foreground sm:grid`}
          >
            <span className="col-start-3 text-right">{t("documents.route.setup")}</span>
            <span className="text-right">{t("documents.route.piece")}</span>
          </div>
          <ol className={`${GRID} relative py-3`}>
            <motion.span
              aria-hidden="true"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="absolute top-6 bottom-6 left-[1.125rem] w-px origin-top bg-line-loud"
            />
            {items.map((item) => {
              const start = index
              if (item.kind === "move") {
                index += 1
                return (
                  <RouteMove
                    key={`${item.step.number}-${item.step.operation_id}`}
                    step={item.step}
                    index={start}
                    onOpen={onOpen}
                  />
                )
              }
              index += item.steps.length + 1
              return (
                <RouteStation
                  key={`${item.machine}-${item.steps[0]?.number}`}
                  station={item}
                  start={start}
                  onOpen={onOpen}
                />
              )
            })}
          </ol>
          <div className={`${GRID} items-baseline border-t border-line-strong pt-4 font-medium`}>
            <span className="col-start-2 font-normal text-muted-foreground">
              {t("documents.route.total")}
            </span>
            <RouteTimes setup={setup} piece={piece} />
          </div>
        </div>
      )}
      <BlockedList blocked={report.blocked} />
    </div>
  )
}
