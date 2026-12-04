import { useSearchParams } from "react-router"
import {
  OperationDetail,
  RouteFlow,
  RouteMap,
  type RunReport,
  type Station,
  StationDetail,
  stationsOf,
  useRunBriefing,
  useRunGeometry,
} from "@/entities/run"
import { ConditionChange } from "@/features/condition-change"
import { PlanDialog } from "@/features/plan-dialog"
import { RouteBriefing } from "@/features/route-briefing"
import { useTranslation } from "@/shared/i18n"
import { Card } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface RouteSectionProps {
  readonly report: RunReport
  readonly onRerun: (runId: string) => void
  readonly onRevision: (runId: string) => void
}

function useStationTitle(): (station: Station) => string {
  const { t } = useTranslation()
  return (station) => {
    if (station.machine !== null) return station.machine
    if (station.kind === "blank") return t("run:flow.blank")
    return t(station.kind === "part" ? "run:flow.part" : "run:flow.blocked")
  }
}

export function RouteSection({ report, onRerun, onRevision }: RouteSectionProps) {
  const geometry = useRunGeometry(report.run_id)
  const briefing = useRunBriefing(report.run_id)
  const titleOf = useStationTitle()
  const [params, setParams] = useSearchParams()
  const stations = stationsOf(report)
  const station =
    stations.find((s) => s.key === params.get("st")) ??
    stations.find((s) => s.machine !== null) ??
    stations[0]
  const step = report.steps.find((s) => s.number === params.get("op"))
  const cards = [...report.cards, ...(report.control === null ? [] : [report.control])]
  const select = (next: { st: string; op?: string }) =>
    setParams({ tab: "route", ...next }, { replace: true, preventScrollReset: true })
  const selectStation = (key: string) => select({ st: key })
  const machines = report.availability.map(([id]) => ({
    id: String(id),
    hint: report.steps.find((s) => s.machine_id === id)?.workplace ?? "",
  }))
  const current = Object.fromEntries(
    report.availability.map(([id, on]) => [String(id), on === true]),
  )
  return (
    <>
      <RouteMap
        report={report}
        geometry={geometry.data ?? null}
        selected={station?.key ?? null}
        operation={step?.number ?? null}
        onSelect={selectStation}
        fallback={
          <RouteFlow
            task={report.task}
            steps={report.steps}
            blocked={report.blocked}
            risks={report.forecast.risks}
            selected={step?.number}
            onSelect={(number) => select({ st: station?.key ?? "", op: number })}
          />
        }
      />
      <div className={styles.split}>
        <div className={styles.panel}>
          {station === undefined ? null : (
            <Card
              title={titleOf(station)}
              description={station.workplace === "" ? undefined : station.workplace}
              aria-live="polite"
            >
              <StationDetail
                station={station}
                task={report.task}
                risk={report.forecast.risks.find((r) => r.machine_id === station.machine)}
                note={
                  briefing.data?.briefing?.stations.find((n) => n.machine_id === station.machine)
                    ?.note
                }
                operation={step?.number ?? null}
                onOperation={(number) => select({ st: station.key, op: number })}
              />
            </Card>
          )}
          {step === undefined ? null : (
            <Card title={`${step.number} ${step.name}`} eyebrow={step.operation_id}>
              <OperationDetail step={step} card={cards.find((c) => c.number === step.number)} />
            </Card>
          )}
        </div>
        <div className={styles.panel}>
          <PlanDialog runId={report.run_id} onRevision={onRevision} />
          <RouteBriefing runId={report.run_id} />
          <ConditionChange
            key={report.run_id}
            runId={report.run_id}
            machines={machines}
            current={current}
            onRerun={onRerun}
          />
        </div>
      </div>
    </>
  )
}
