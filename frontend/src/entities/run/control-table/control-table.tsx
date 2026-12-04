import { useTranslation } from "@/shared/i18n"
import { DataTable, NoValue } from "@/shared/ui"
import type { ControlRow } from "../run.types"

export interface ControlTableProps {
  readonly rows: readonly ControlRow[]
}

export function ControlTable({ rows }: ControlTableProps) {
  const { t } = useTranslation()
  return (
    <DataTable
      caption={t("run:control.caption")}
      rows={rows}
      rowKey={(row) => row.number}
      columns={[
        { key: "number", header: t("run:control.number"), render: (r) => r.number, mono: true },
        {
          key: "element",
          header: t("run:control.element"),
          render: (r) => `${r.element_id} ${r.parameter}`,
        },
        { key: "criterion", header: t("run:control.criterion"), render: (r) => r.criterion },
        {
          key: "instrument",
          header: t("run:control.instrument"),
          render: (r) => (r.instrument_id === null ? <NoValue /> : r.instrument_id),
          mono: true,
        },
        { key: "source", header: t("run:control.source"), render: (r) => r.requirement_id },
        { key: "result", header: t("run:control.result"), render: (r) => r.conclusion },
      ]}
    />
  )
}
