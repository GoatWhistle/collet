import { useFormatters, useTranslation } from "@/shared/i18n"
import { DataTable, NoValue, Stat, StatusBadge } from "@/shared/ui"
import { ControlTable } from "../control-table/control-table"
import { choiceText, rejectionText } from "../reason-text/reason-text"
import type { OperationCard, RouteStep } from "../run.types"
import { TransitionsTable } from "../transitions-table/transitions-table"
import styles from "./operation-detail.module.css"

export interface OperationDetailProps {
  readonly step: RouteStep
  readonly card: OperationCard | undefined
}

export function OperationDetail({ step, card }: OperationDetailProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  return (
    <div className={styles.detail}>
      <dl className={styles.facts}>
        <Stat label={t("run:operation.machine")} value={step.machine_id} hint={step.workplace} />
        <Stat
          label={t("run:operation.time")}
          value={t("run:operation.timeValue", {
            setup: format.number(step.setup_min, 1),
            piece: format.number(step.piece_min, 1),
          })}
        />
        <Stat
          label={t("run:operation.elements")}
          value={step.element_ids.length > 0 ? step.element_ids.join(" ") : <NoValue />}
        />
      </dl>
      <p className={styles.reason}>{choiceText(t, step.reason)}</p>
      {step.candidates.length > 0 ? (
        <DataTable
          caption={t("run:operation.candidates")}
          rows={step.candidates}
          rowKey={(c) => c.machine_id}
          columns={[
            {
              key: "machine",
              header: t("run:operation.candidate"),
              render: (c) => c.machine_id,
              mono: true,
            },
            {
              key: "eligible",
              header: t("run:operation.eligible"),
              render: (c) => (
                <StatusBadge
                  tone={c.eligible ? "success" : "danger"}
                  label={t(c.eligible ? "run:operation.yes" : "run:operation.no")}
                />
              ),
            },
            {
              key: "risk",
              header: t("run:operation.risk"),
              render: (c) => (c.risk === null ? <NoValue /> : format.number(c.risk, 2)),
              numeric: true,
            },
            {
              key: "why",
              header: t("run:operation.why"),
              render: (c) =>
                c.rejected_because === null ? "" : rejectionText(t, c.rejected_because),
            },
          ]}
        />
      ) : null}
      {card === undefined ? null : (
        <>
          <p className={styles.setup}>
            <span>{t("run:operation.setup")}</span> {card.setup}
          </p>
          <TransitionsTable transitions={card.transitions} />
          {card.controls.length > 0 ? <ControlTable rows={card.controls} /> : null}
        </>
      )}
    </div>
  )
}
