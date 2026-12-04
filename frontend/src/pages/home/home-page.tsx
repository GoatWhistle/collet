import { useNavigate } from "react-router"
import { HealthCard } from "@/entities/health"
import { type RunSummary, useRuns } from "@/entities/run"
import { StartRun } from "@/features/start-run"
import { useDocumentTitle, useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import {
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  NoValue,
  PageHeader,
  Skeleton,
  StatusBadge,
} from "@/shared/ui"
import styles from "./home-page.module.css"

function RecentRuns() {
  const { t } = useTranslation()
  const format = useFormatters()
  const errorText = useErrorText()
  const navigate = useNavigate()
  const runs = useRuns()
  if (runs.isError)
    return <ErrorState title={errorText(runs.error)} onRetry={() => void runs.refetch()} />
  if (runs.data === undefined) return <Skeleton lines={4} />
  if (runs.data.runs.length === 0)
    return (
      <EmptyState
        icon="empty"
        title={t("home:runs.empty")}
        description={t("home:runs.emptyHint")}
      />
    )
  return (
    <DataTable<RunSummary>
      caption={t("home:runs.title")}
      rows={runs.data.runs}
      rowKey={(r) => r.run_id}
      stagger
      onRowClick={(r) => void navigate(`/runs/${r.run_id}`, { viewTransition: true })}
      rowLabel={(r) => t("home:runs.open", { part: r.part_id })}
      columns={[
        { key: "part", header: t("home:runs.part"), render: (r) => r.part_id, mono: true },
        { key: "date", header: t("home:runs.date"), render: (r) => format.dateTime(r.created_at) },
        { key: "source", header: t("home:runs.source"), render: (r) => r.source, mono: true },
        { key: "steps", header: t("home:runs.steps"), render: (r) => r.step_count, numeric: true },
        {
          key: "blocked",
          header: t("home:runs.blocked"),
          render: (r) =>
            r.blocked_count > 0 ? (
              <StatusBadge tone="danger" label={format.integer(r.blocked_count)} />
            ) : (
              <NoValue />
            ),
        },
        {
          key: "questions",
          header: t("home:runs.questions"),
          render: (r) =>
            r.question_count > 0 ? (
              <StatusBadge
                tone="warning"
                icon="question"
                label={format.integer(r.question_count)}
              />
            ) : (
              <StatusBadge tone="success" label={t("home:runs.noQuestions")} />
            ),
        },
        {
          key: "parent",
          header: t("home:runs.parent"),
          render: (r) =>
            r.status === "awaiting_decision" ? (
              <StatusBadge tone="warning" label={t("home:runs.waiting")} />
            ) : r.parent_run_id === null ? (
              <NoValue />
            ) : (
              t("home:runs.rerun")
            ),
        },
      ]}
    />
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  useDocumentTitle(null)
  return (
    <div className={styles.page}>
      <PageHeader title={t("home:title")} description={t("home:description")} />
      <div className={styles.panels}>
        <StartRun onStarted={(id) => void navigate(`/runs/${id}`, { viewTransition: true })} />
        <HealthCard />
      </div>
      <Card title={t("home:runs.title")} description={t("home:runs.description")}>
        <RecentRuns />
      </Card>
    </div>
  )
}
