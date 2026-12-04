import type { RunReport } from "@/entities/run"
import { useTranslation } from "@/shared/i18n"
import { Card, DataTable, EmptyState, StatusBadge } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface QuestionsSectionProps {
  readonly report: RunReport
}

export function QuestionsSection({ report }: QuestionsSectionProps) {
  const { t } = useTranslation()
  return (
    <div className={styles.split}>
      <Card title={t("run:questions.title")} description={t("run:questions.description")}>
        {report.questions.length === 0 ? (
          <EmptyState
            icon="success"
            title={t("run:questions.none")}
            description={t("run:questions.noneHint")}
          />
        ) : (
          <ol className={styles.list}>
            {report.questions.map((q) => (
              <li key={q.text} className={styles.blockedItem}>
                <StatusBadge
                  tone="warning"
                  icon="question"
                  label={q.operation_id ?? t("run:questions.general")}
                />
                <span lang="ru">{q.text}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>
      <Card title={t("run:questions.norms")} description={t("run:questions.normsHint")}>
        <DataTable
          caption={t("run:questions.norms")}
          rows={report.norms}
          rowKey={(n) => n.norm_id}
          columns={[
            { key: "id", header: t("run:questions.norm"), render: (n) => n.norm_id, mono: true },
            {
              key: "text",
              header: t("run:questions.text"),
              render: (n) => <span lang="ru">{n.text}</span>,
            },
            { key: "use", header: t("run:questions.use"), render: (n) => n.applies_to, mono: true },
          ]}
        />
      </Card>
    </div>
  )
}
