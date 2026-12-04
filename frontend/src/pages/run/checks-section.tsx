import { CheckList, type DirectiveOutcome, type RunReport } from "@/entities/run"
import { DecisionPanel } from "@/features/plan-decisions"
import { useTranslation } from "@/shared/i18n"
import { Card, DataTable, EmptyState, StatusBadge, type StatusTone } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface ChecksSectionProps {
  readonly report: RunReport
}

const OUTCOME_TONE: Readonly<Record<DirectiveOutcome["status"], StatusTone>> = {
  applied: "success",
  rejected: "danger",
  unused: "neutral",
}

function useDirectiveText() {
  const { t } = useTranslation()
  return (outcome: DirectiveOutcome) => {
    const d = outcome.directive
    return t(`run:directives.kinds.${d.kind}` as "run:directives.kinds.pin_machine", {
      operation: d.operation_id ?? t("run:directives.any"),
      machine: d.machine_id ?? "",
      element: d.element_id ?? "",
      other: d.other_operation_id ?? "",
      value: d.value ?? "",
    })
  }
}

export function ChecksSection({ report }: ChecksSectionProps) {
  const { t } = useTranslation()
  const directiveText = useDirectiveText()
  return (
    <div className={styles.split}>
      <div className={styles.panel}>
        <Card title={t("run:checks.title")} description={t("run:checks.description")}>
          <CheckList checks={report.checks} />
        </Card>
        <Card title={t("run:checks.repairs")} description={t("run:checks.repairsHint")}>
          {report.repairs.length === 0 ? (
            <EmptyState icon="verified" title={t("run:checks.noRepairs")} />
          ) : (
            <DataTable
              caption={t("run:checks.repairs")}
              rows={report.repairs}
              rowKey={(r) => `${r.iteration}-${r.check}-${r.action}`}
              columns={[
                {
                  key: "it",
                  header: t("run:checks.iteration"),
                  render: (r) => r.iteration,
                  mono: true,
                },
                {
                  key: "problem",
                  header: t("run:checks.problem"),
                  render: (r) => r.problem,
                  mono: true,
                },
                {
                  key: "action",
                  header: t("run:checks.action"),
                  render: (r) => r.action,
                  mono: true,
                },
              ]}
            />
          )}
        </Card>
      </div>
      <div className={styles.panel}>
        <DecisionPanel runId={report.run_id} decisions={report.decisions} />
        <Card title={t("run:directives.title")} description={t("run:directives.description")}>
          {report.directives.length === 0 ? (
            <EmptyState icon="chat" title={t("run:directives.none")} />
          ) : (
            <ol className={styles.list}>
              {report.directives.map((outcome) => (
                <li key={JSON.stringify(outcome.directive)} className={styles.blockedItem}>
                  <StatusBadge
                    tone={OUTCOME_TONE[outcome.status]}
                    label={t(`run:dialog.outcome.${outcome.status}`)}
                  />
                  <span>{directiveText(outcome)}</span>
                  {outcome.reason === "" ? null : (
                    <code className={styles.evidence}>{outcome.reason}</code>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  )
}
