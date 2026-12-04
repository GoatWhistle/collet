import { useFormatters, useTranslation } from "@/shared/i18n"
import { DataTable, NoValue } from "@/shared/ui"
import type { TransitionPlan } from "../run.types"
import styles from "./transitions-table.module.css"

export interface TransitionsTableProps {
  readonly transitions: readonly TransitionPlan[]
}

export function TransitionsTable({ transitions }: TransitionsTableProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const tooling = (plan: TransitionPlan) =>
    [
      plan.tool?.resource_id,
      plan.holder?.resource_id,
      ...plan.workholding.map((item) => item.resource_id),
    ]
      .filter((id): id is string => id !== undefined)
      .join(" ")
  return (
    <DataTable
      caption={t("run:operation.transitions")}
      rows={transitions}
      rowKey={(plan) => plan.number}
      columns={[
        { key: "number", header: t("run:operation.number"), render: (p) => p.number, mono: true },
        { key: "action", header: t("run:operation.action"), render: (p) => p.action },
        {
          key: "tool",
          header: t("run:operation.tooling"),
          render: (p) => tooling(p) || <NoValue />,
          mono: true,
        },
        {
          key: "mode",
          header: t("run:operation.mode"),
          render: (p) =>
            p.mode === null ? (
              <NoValue />
            ) : (
              <span className={styles.mode}>
                <span>{t("run:operation.rpm", { value: format.integer(p.mode.rpm) })}</span>
                <span>{t("run:operation.feed", { value: format.integer(p.mode.feed) })}</span>
                {p.mode.depth === null ? null : (
                  <span>{t("run:operation.depth", { value: format.number(p.mode.depth, 2) })}</span>
                )}
                <span>{t("run:operation.passes", { count: p.mode.passes })}</span>
              </span>
            ),
        },
        {
          key: "source",
          header: t("run:operation.modeSource"),
          render: (p) => p.mode?.mode_id ?? <NoValue />,
          mono: true,
        },
        {
          key: "checks",
          header: t("run:operation.checks"),
          render: (p) => p.checks.join(" "),
          mono: true,
        },
      ]}
    />
  )
}
