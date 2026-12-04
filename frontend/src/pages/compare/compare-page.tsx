import { useParams } from "react-router"
import { RouteLanes, rejectionText, useRun, useRunComparison } from "@/entities/run"
import { useDocumentTitle, useErrorText, useTranslation } from "@/shared/i18n"
import {
  ButtonLink,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  NoValue,
  PageHeader,
  ScrollArea,
  Skeleton,
  Stat,
  StatusBadge,
  type StatusTone,
} from "@/shared/ui"
import styles from "./compare-page.module.css"

const CHANGE_TONE: Readonly<Record<string, StatusTone>> = {
  reassigned: "warning",
  added: "accent",
  removed: "danger",
}

export function ComparePage() {
  const { runId = "", otherId = "" } = useParams()
  const { t } = useTranslation()
  const errorText = useErrorText()
  useDocumentTitle(t("compare:title"))
  const comparison = useRunComparison(runId, otherId)
  const base = useRun(runId)
  const other = useRun(otherId)
  const failed = comparison.error ?? base.error ?? other.error
  if (failed !== null)
    return <ErrorState title={errorText(failed)} onRetry={() => void comparison.refetch()} />
  if (comparison.data === undefined || base.data === undefined || other.data === undefined)
    return <Skeleton shape="block" />
  const diff = comparison.data
  const changeLabel = (change: string) =>
    change in CHANGE_TONE ? t(`compare:change.${change as "added"}`) : change
  return (
    <div className={styles.page}>
      <PageHeader
        title={t("compare:title")}
        description={t("compare:description", { part: other.data.task.part_id })}
        actions={
          <>
            <ButtonLink to={`/runs/${runId}`} variant="secondary">
              {t("compare:openBase")}
            </ButtonLink>
            <ButtonLink to={`/runs/${otherId}`} icon="next">
              {t("compare:openOther")}
            </ButtonLink>
          </>
        }
      />
      <Card title={t("compare:summary")}>
        <dl className={styles.stats}>
          <Stat
            label={t("compare:availability")}
            value={
              diff.availability_changes.length === 0 ? (
                <NoValue />
              ) : (
                <span className={styles.badges}>
                  {diff.availability_changes.map(([raw, , now]) => {
                    const machine = String(raw)
                    return (
                      <StatusBadge
                        key={machine}
                        tone={now ? "success" : "danger"}
                        label={t(now ? "compare:machineOn" : "compare:machineOff", { machine })}
                      />
                    )
                  })}
                </span>
              )
            }
          />
          <Stat label={t("compare:moved")} value={diff.steps.length} />
          <Stat
            label={t("compare:blocked")}
            value={t("compare:beforeAfter", {
              before: diff.blocked_before.length,
              after: diff.blocked_after.length,
            })}
          />
          <Stat
            label={t("compare:questions")}
            value={t("compare:beforeAfter", {
              before: diff.questions_before,
              after: diff.questions_after,
            })}
          />
        </dl>
        {diff.steps.length === 0 ? (
          <EmptyState icon="success" title={t("compare:noChanges")} />
        ) : (
          <DataTable
            caption={t("compare:moved")}
            rows={diff.steps}
            rowKey={(s) => s.operation_id}
            columns={[
              {
                key: "op",
                header: t("compare:operation"),
                render: (s) => s.operation_id,
                mono: true,
              },
              {
                key: "before",
                header: t("compare:before"),
                render: (s) => s.before ?? <NoValue />,
                mono: true,
              },
              {
                key: "after",
                header: t("compare:after"),
                render: (s) => s.after ?? <NoValue />,
                mono: true,
              },
              {
                key: "change",
                header: t("compare:changeColumn"),
                render: (s) => (
                  <StatusBadge
                    tone={CHANGE_TONE[s.change] ?? "neutral"}
                    label={changeLabel(s.change)}
                  />
                ),
              },
            ]}
          />
        )}
        {other.data.blocked.length > 0 ? (
          <ul className={styles.blocked}>
            {other.data.blocked.map((b) => (
              <li key={b.operation_id}>
                <StatusBadge tone="danger" label={`${b.operation_id} ${b.name}`} />
                <span>{rejectionText(t, b.reason.split(": ")[1]?.split(";")[0] ?? b.reason)}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
      <div className={styles.routes}>
        {[base.data, other.data].map((report, index) => (
          <Card
            key={report.run_id}
            title={t(index === 0 ? "compare:baseRoute" : "compare:otherRoute")}
          >
            <ScrollArea axis="inline">
              <RouteLanes steps={report.steps} risks={report.forecast.risks} selected={null} />
            </ScrollArea>
          </Card>
        ))}
      </div>
    </div>
  )
}
