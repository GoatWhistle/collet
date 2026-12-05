"use client"

import { formatNumber, useT } from "@/lib/i18n"
import { BlockedList } from "./blocked-list"
import { Minutes } from "./chips"
import { QuietEmpty } from "./pending-documents"
import type { RunReport } from "./report"
import { RouteStep } from "./route-step"

export function RouteCard({
  report,
  onOpen,
}: {
  readonly report: RunReport
  readonly onOpen: (operationId: string) => void
}) {
  const { t, locale } = useT()
  const unit = t("common.units.min")
  const setup = report.steps.reduce((sum, step) => sum + step.setup_min, 0)
  const piece = report.steps.reduce((sum, step) => sum + step.piece_min, 0)
  return (
    <div className="space-y-8">
      {report.steps.length === 0 ? (
        <QuietEmpty text={t("documents.route.empty")} />
      ) : (
        <div>
          <div className="hidden grid-cols-[2.25rem_minmax(0,1fr)_5.5rem_5.5rem] gap-x-4 border-b border-line pb-3 text-sm text-muted-foreground sm:grid">
            <span />
            <span />
            <span className="text-right">{t("documents.route.setup")}</span>
            <span className="text-right">{t("documents.route.piece")}</span>
          </div>
          <ol className="relative">
            <span
              aria-hidden="true"
              className="absolute top-8 bottom-8 left-[1.125rem] w-px bg-linear-to-b from-line-loud via-line-strong to-transparent"
            />
            {report.steps.map((step, index) => (
              <RouteStep
                key={`${step.number}-${step.operation_id}`}
                step={step}
                index={index}
                onOpen={onOpen}
              />
            ))}
          </ol>
          <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 border-t border-line-strong pt-4 text-sm sm:grid-cols-[2.25rem_minmax(0,1fr)_5.5rem_5.5rem]">
            <span />
            <span className="text-muted-foreground">{t("documents.route.total")}</span>
            <span className="hidden text-right font-medium sm:block">
              <Minutes value={formatNumber(locale, setup, 1)} unit={unit} />
            </span>
            <span className="hidden text-right font-medium sm:block">
              <Minutes value={formatNumber(locale, piece, 1)} unit={unit} />
            </span>
            <p className="col-start-2 mt-1 flex gap-5 font-medium sm:hidden">
              <span className="font-normal text-muted-foreground">
                {t("documents.route.setup")}
              </span>
              <Minutes value={formatNumber(locale, setup, 1)} unit={unit} />
              <span className="font-normal text-muted-foreground">
                {t("documents.route.piece")}
              </span>
              <Minutes value={formatNumber(locale, piece, 1)} unit={unit} />
            </p>
          </div>
        </div>
      )}
      <BlockedList blocked={report.blocked} />
    </div>
  )
}
