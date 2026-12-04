import { useFormatters, useTranslation } from "@/shared/i18n"
import { DataTable } from "@/shared/ui"
import {
  type CatalogData,
  type CatalogTableId,
  machineColumns,
  modeColumns,
  normColumns,
  operationColumns,
  resourceColumns,
  ruleColumns,
  transitionColumns,
} from "./catalog-columns"

export interface CatalogTableProps {
  readonly catalog: CatalogData
  readonly table: CatalogTableId
}

export function CatalogTable({ catalog, table }: CatalogTableProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const caption = t(`reference:tab.${table}`)
  switch (table) {
    case "machines":
      return (
        <DataTable
          caption={caption}
          columns={machineColumns(t, format)}
          rows={catalog.machines}
          rowKey={(row) => row.machine_id}
          stagger
        />
      )
    case "operations":
      return (
        <DataTable
          caption={caption}
          columns={operationColumns(t, format)}
          rows={catalog.operations}
          rowKey={(row) => row.operation_id}
          stagger
        />
      )
    case "transitions":
      return (
        <DataTable
          caption={caption}
          columns={transitionColumns(t)}
          rows={catalog.transitions}
          rowKey={(row) => row.transition_id}
          stagger
        />
      )
    case "resources":
      return (
        <DataTable
          caption={caption}
          columns={resourceColumns(t, format)}
          rows={catalog.resources}
          rowKey={(row) => row.resource_id}
          stagger
        />
      )
    case "modes":
      return (
        <DataTable
          caption={caption}
          columns={modeColumns(t, format)}
          rows={catalog.modes}
          rowKey={(row) => row.cutting_mode_id}
          stagger
        />
      )
    case "norms":
      return (
        <DataTable
          caption={caption}
          columns={normColumns(t)}
          rows={catalog.norms}
          rowKey={(row) => row.norm_id}
          stagger
        />
      )
    case "rules":
      return (
        <DataTable
          caption={caption}
          columns={ruleColumns(t)}
          rows={catalog.rules}
          rowKey={(row) => row.rule_id}
          stagger
        />
      )
  }
}

export const CATALOG_TABLES: readonly CatalogTableId[] = [
  "machines",
  "operations",
  "transitions",
  "resources",
  "modes",
  "norms",
  "rules",
]

export function catalogCount(catalog: CatalogData, table: CatalogTableId): number {
  return catalog[table].length
}
