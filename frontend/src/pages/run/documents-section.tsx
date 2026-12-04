import { ControlTable, documentUrl, type RunReport, useRunDocuments } from "@/entities/run"
import { useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import { Card, DataTable, DownloadLink, ErrorState, Skeleton } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface DocumentsSectionProps {
  readonly report: RunReport
}

const KINDS = new Set(["route_card", "operation_cards", "summary", "workbook", "sketch", "package"])

export function DocumentsSection({ report }: DocumentsSectionProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const errorText = useErrorText()
  const documents = useRunDocuments(report.run_id)
  const cardOf = (kind: string, number: string) =>
    kind === "transport"
      ? t("run:documents.routeOnly")
      : kind === "control"
        ? t("run:documents.controlCard", { number })
        : t("run:documents.operationCard", { number })
  return (
    <>
      <Card title={t("run:documents.files")} description={t("run:documents.filesHint")}>
        {documents.isError ? (
          <ErrorState title={errorText(documents.error)} onRetry={() => void documents.refetch()} />
        ) : documents.data === undefined ? (
          <Skeleton lines={3} />
        ) : (
          <ul className={styles.files}>
            {documents.data.documents.map((d) => (
              <li key={d.kind} className={styles.file}>
                <span className={styles.fileName}>
                  {KINDS.has(d.kind) ? t(`run:artifact.${d.kind as "summary"}`) : d.kind}
                </span>
                <span className={styles.evidence}>{d.filename}</span>
                <DownloadLink href={documentUrl(report.run_id, d.kind)}>
                  {t("run:documents.download", { size: format.number(d.size_bytes / 1024, 0) })}
                </DownloadLink>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={t("run:documents.routeCard")} eyebrow={t("run:documents.routeSource")}>
        <DataTable
          caption={t("run:documents.routeCard")}
          rows={report.steps}
          rowKey={(s) => s.number}
          columns={[
            { key: "n", header: t("run:control.number"), render: (s) => s.number, mono: true },
            {
              key: "op",
              header: t("run:documents.operation"),
              render: (s) => `${s.name} ${s.operation_id}`,
            },
            { key: "wp", header: t("run:documents.workplace"), render: (s) => s.workplace },
            {
              key: "m",
              header: t("run:operation.machine"),
              render: (s) => s.machine_id,
              mono: true,
            },
            {
              key: "setup",
              header: t("run:documents.setup"),
              render: (s) => format.number(s.setup_min, 1),
              numeric: true,
            },
            {
              key: "piece",
              header: t("run:documents.piece"),
              render: (s) => format.number(s.piece_min, 1),
              numeric: true,
            },
            {
              key: "card",
              header: t("run:documents.card"),
              render: (s) => cardOf(s.kind, s.number),
            },
          ]}
        />
      </Card>
      {report.control === null ? null : (
        <Card
          title={t("run:documents.controlCard", { number: report.control.number })}
          description={report.control.setup}
        >
          <ControlTable rows={report.control.controls} />
        </Card>
      )}
    </>
  )
}
