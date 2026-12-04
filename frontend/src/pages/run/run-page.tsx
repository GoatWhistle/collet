import { useNavigate, useParams, useSearchParams } from "react-router"
import { documentUrl, type RunReport, useRun } from "@/entities/run"
import { DecisionPanel } from "@/features/plan-decisions"
import { useDocumentTitle, useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import {
  ButtonLink,
  DownloadLink,
  ErrorState,
  PageHeader,
  Skeleton,
  type TabItem,
  Tabs,
  tabPanelId,
} from "@/shared/ui"
import { AgentsSection } from "./agents-section"
import { ChecksSection } from "./checks-section"
import { DocumentsSection } from "./documents-section"
import { ForecastSection } from "./forecast-section"
import { PartSection } from "./part-section"
import { QuestionsSection } from "./questions-section"
import { RouteSection } from "./route-section"
import styles from "./run-page.module.css"
import { TraceSection } from "./trace-section"

const TABS = [
  "route",
  "checks",
  "agents",
  "part",
  "documents",
  "forecast",
  "questions",
  "trace",
] as const
type Tab = (typeof TABS)[number]
const PREFIX = "run"

function isTab(value: string | null): value is Tab {
  return value !== null && (TABS as readonly string[]).includes(value)
}

function Section({ tab, report }: { readonly tab: Tab; readonly report: RunReport }) {
  const navigate = useNavigate()
  const onRerun = (next: string) =>
    void navigate(`/runs/${report.run_id}/compare/${next}`, { viewTransition: true })
  const onRevision = (next: string) => void navigate(`/runs/${next}`, { viewTransition: true })
  if (tab === "route")
    return <RouteSection report={report} onRerun={onRerun} onRevision={onRevision} />
  if (tab === "checks") return <ChecksSection report={report} />
  if (tab === "agents") return <AgentsSection report={report} />
  if (tab === "part") return <PartSection report={report} />
  if (tab === "documents") return <DocumentsSection report={report} />
  if (tab === "forecast") return <ForecastSection report={report} />
  if (tab === "questions") return <QuestionsSection report={report} />
  return <TraceSection report={report} />
}

export function RunPage() {
  const { runId = "" } = useParams()
  const { t } = useTranslation()
  const format = useFormatters()
  const errorText = useErrorText()
  const run = useRun(runId)
  const [params, setParams] = useSearchParams()
  const raw = params.get("tab")
  const tab: Tab = isTab(raw) ? raw : "route"
  const report = run.data
  useDocumentTitleFor(report)
  if (run.isError)
    return <ErrorState title={errorText(run.error)} onRetry={() => void run.refetch()} />
  if (report === undefined) return <Skeleton shape="block" />
  const pending = report.decisions.filter((d) => d.chosen === null)
  const counts: Partial<Record<Tab, number>> = {
    route: report.steps.length,
    checks: report.repairs.length + pending.length,
    questions: report.questions.length,
  }
  const items: TabItem<Tab>[] = TABS.map((value) => ({
    value,
    label: t(`run:tabs.${value}`),
    count: counts[value],
  }))
  return (
    <div className={styles.page}>
      <PageHeader
        title={t("run:page.title", { part: report.task.part_id, name: report.task.name })}
        description={t("run:page.description", {
          material: report.task.material,
          batch: report.task.batch,
          date: format.dateTime(report.created_at),
        })}
        actions={
          <>
            {report.parent_run_id === null ? null : (
              <ButtonLink
                to={`/runs/${report.parent_run_id}/compare/${report.run_id}`}
                variant="secondary"
                icon="compare"
              >
                {t("run:page.compareParent")}
              </ButtonLink>
            )}
            {report.status === "completed" ? (
              <DownloadLink
                href={documentUrl(report.run_id, "package")}
                variant="primary"
                size="regular"
              >
                {t("run:page.package")}
              </DownloadLink>
            ) : null}
          </>
        }
      />
      {pending.length > 0 ? <DecisionPanel runId={report.run_id} decisions={pending} /> : null}
      <Tabs
        label={t("run:tabs.label")}
        items={items}
        value={tab}
        idPrefix={PREFIX}
        onChange={(next) => setParams({ tab: next }, { replace: true })}
      />
      <div
        role="tabpanel"
        id={tabPanelId(PREFIX, tab)}
        aria-labelledby={`${PREFIX}-tab-${tab}`}
        className={styles.panel}
      >
        <Section tab={tab} report={report} />
      </div>
    </div>
  )
}

function useDocumentTitleFor(report: RunReport | undefined) {
  const { t } = useTranslation()
  useDocumentTitle(
    report === undefined
      ? t("run:page.loading")
      : t("run:page.tabTitle", { part: report.task.part_id }),
  )
}
