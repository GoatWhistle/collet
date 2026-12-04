import { useSearchParams } from "react-router"
import { useCatalog } from "@/entities/reference"
import { OperationDetail, RouteLanes, type RunReport, rejectionText } from "@/entities/run"
import { ConditionChange } from "@/features/condition-change"
import { useFormatters, useTranslation } from "@/shared/i18n"
import { Card, EmptyState, ScrollArea, StatusBadge } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface RouteSectionProps {
  readonly report: RunReport
  readonly onRerun: (runId: string) => void
}

export function RouteSection({ report, onRerun }: RouteSectionProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const selected = params.get("op") ?? report.steps[0]?.number ?? null
  const step = report.steps.find((s) => s.number === selected)
  const cards = [...report.cards, ...(report.control === null ? [] : [report.control])]
  const card = cards.find((c) => c.number === step?.number)
  const hints = new Map(catalog.data?.machines.map((m) => [m.machine_id, m.equipment_type]))
  const machines = report.availability.map(([id]) => ({
    id: String(id),
    hint: hints.get(String(id)) ?? "",
  }))
  const current = Object.fromEntries(
    report.availability.map(([id, on]) => [String(id), on === true]),
  )
  const setup = report.steps.reduce((sum, s) => sum + s.setup_min, 0)
  const piece = report.steps.reduce((sum, s) => sum + s.piece_min, 0)
  return (
    <>
      <div className={styles.split}>
        <Card
          title={t("run:route.title")}
          description={t("run:route.totals", {
            steps: report.steps.length,
            setup: format.number(setup, 0),
            piece: format.number(piece, 1),
          })}
        >
          <ScrollArea axis="inline">
            <RouteLanes
              steps={report.steps}
              risks={report.forecast.risks}
              selected={selected}
              onSelect={(number) =>
                setParams({ tab: "route", op: number }, { replace: true, preventScrollReset: true })
              }
            />
          </ScrollArea>
        </Card>
        <Card
          title={step === undefined ? t("run:route.pick") : `${step.number} ${step.name}`}
          eyebrow={step?.operation_id}
          aria-live="polite"
        >
          {step === undefined ? (
            <EmptyState icon="empty" title={t("run:route.pick")} />
          ) : (
            <OperationDetail step={step} card={card} />
          )}
        </Card>
      </div>
      {report.blocked.length > 0 ? (
        <Card title={t("run:route.blocked")} description={t("run:route.blockedHint")}>
          <ul className={styles.list}>
            {report.blocked.map((b) => (
              <li key={b.operation_id} className={styles.blockedItem}>
                <StatusBadge tone="danger" label={`${b.operation_id} ${b.name}`} />
                <span>
                  {b.reason
                    .split("; ")
                    .map((part) => {
                      const [machine, why = ""] = part.split(": ", 2)
                      return why === "" ? part : `${machine} ${rejectionText(t, why)}`
                    })
                    .join(", ")}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <ConditionChange
        key={report.run_id}
        runId={report.run_id}
        machines={machines}
        current={current}
        onRerun={onRerun}
      />
    </>
  )
}
