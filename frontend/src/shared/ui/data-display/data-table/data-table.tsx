import { clsx } from "clsx"
import type { ReactNode } from "react"
import { useTranslation } from "../../../i18n"
import { staggerStyle } from "../../../motion"
import { ScrollArea } from "../../layout/scroll-area/scroll-area"
import styles from "./data-table.module.css"

export interface DataColumn<Row> {
  readonly key: string
  readonly header: string
  readonly render: (row: Row) => ReactNode
  readonly numeric?: boolean
  readonly mono?: boolean
}

export interface DataTableProps<Row> {
  readonly caption: string
  readonly columns: readonly DataColumn<Row>[]
  readonly rows: readonly Row[]
  readonly rowKey: (row: Row) => string
  readonly onRowClick?: ((row: Row) => void) | undefined
  readonly selectedKey?: string | null | undefined
  readonly rowLabel?: ((row: Row) => string) | undefined
  readonly stagger?: boolean | undefined
  readonly className?: string | undefined
}

interface CellProps<Row> {
  readonly row: Row
  readonly column: DataColumn<Row>
  readonly first: boolean
  readonly onRowClick: ((row: Row) => void) | undefined
  readonly label: string | undefined
}

function Cell<Row>({ row, column, first, onRowClick, label }: CellProps<Row>) {
  const content = column.render(row)
  const className = clsx(column.numeric && styles.numeric, column.mono && styles.mono)
  if (!first || onRowClick === undefined) return <td className={className}>{content}</td>
  return (
    <td className={className}>
      <button
        type="button"
        className={styles.rowButton}
        aria-label={label}
        onClick={() => onRowClick(row)}
      >
        {content}
      </button>
    </td>
  )
}

export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  onRowClick,
  selectedKey,
  rowLabel,
  stagger = false,
  className,
}: DataTableProps<Row>) {
  const { t } = useTranslation()
  return (
    <ScrollArea
      axis="inline"
      className={clsx(styles.frame, className)}
      role="region"
      aria-label={t("common:table.region")}
      tabIndex={0}
    >
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={clsx(column.numeric && styles.numeric)}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key = rowKey(row)
            return (
              <tr
                key={key}
                className={clsx(
                  onRowClick !== undefined && styles.clickable,
                  stagger && styles.entering,
                )}
                style={stagger ? staggerStyle(index) : undefined}
                data-selected={selectedKey === key}
              >
                {columns.map((column, columnIndex) => (
                  <Cell
                    key={column.key}
                    row={row}
                    column={column}
                    first={columnIndex === 0}
                    onRowClick={onRowClick}
                    label={rowLabel?.(row)}
                  />
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </ScrollArea>
  )
}
