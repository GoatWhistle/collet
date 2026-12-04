import { useId, useLayoutEffect, useRef, useState } from "react"
import { useElementWidth } from "@/shared/hooks"
import { useTranslation } from "@/shared/i18n"
import { Button, Card } from "@/shared/ui"
import type { ColumnLinks } from "../reference.queries"
import { columnKey, columnsOf, type LinkPath, measurePaths } from "./link-geometry"
import { LinkList } from "./link-list"
import styles from "./link-schema.module.css"
import { tableName } from "./table-name"

export interface LinkSchemaProps {
  readonly data: ColumnLinks
}

export function LinkSchema({ data }: LinkSchemaProps) {
  const { t } = useTranslation()
  const markerId = useId()
  const [containerRef, width] = useElementWidth<HTMLDivElement>(960)
  const cells = useRef(new Map<string, HTMLElement>())
  const [paths, setPaths] = useState<LinkPath[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (container === null || width === 0) return
    setPaths(measurePaths(container, cells.current, data.links))
    setHeight(container.scrollHeight)
  }, [containerRef, width, data.links])

  const touches = (path: LinkPath) =>
    selected !== null &&
    (path.link.source_table === selected || path.link.target_table === selected)
  const activeColumns = new Set(
    paths
      .filter(touches)
      .flatMap((p) => [
        columnKey(p.link.source_table, p.link.source_column),
        columnKey(p.link.target_table, p.link.target_column),
      ]),
  )

  return (
    <div className={styles.schema}>
      <p className={styles.legend}>
        <span>{t("reference:links.hint")}</span>
        <span className={styles.legendMany}>{t("reference:links.many")}</span>
      </p>
      <div ref={containerRef} className={styles.diagram} data-selected={selected !== null}>
        <svg className={styles.lines} width={width} height={height} aria-hidden="true">
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path className={styles.arrow} d="M 0 0 L 8 4 L 0 8 z" />
            </marker>
          </defs>
          {paths.map((path) => (
            <path
              key={path.key}
              className={styles.line}
              d={path.d}
              data-many={path.link.many}
              data-active={touches(path)}
              markerEnd={`url(#${markerId})`}
            />
          ))}
        </svg>
        {data.tables.map((table) => (
          <Card
            key={table.table_id}
            as="section"
            className={styles.box}
            data-active={selected === table.table_id}
          >
            <Button
              variant="ghost"
              className={styles.head}
              aria-pressed={selected === table.table_id}
              onClick={() => setSelected(selected === table.table_id ? null : table.table_id)}
            >
              <span className={styles.code}>{table.table_id}</span>
              <span className={styles.name}>{tableName(t, table.name)}</span>
            </Button>
            <ul className={styles.columns}>
              {columnsOf(table.table_id, data.links).map((column) => {
                const key = columnKey(table.table_id, column)
                return (
                  <li
                    key={key}
                    className={styles.column}
                    data-active={activeColumns.has(key)}
                    ref={(element) => {
                      if (element === null) cells.current.delete(key)
                      else cells.current.set(key, element)
                    }}
                  >
                    {column}
                  </li>
                )
              })}
            </ul>
          </Card>
        ))}
      </div>
      <div className={styles.narrow}>
        <LinkList data={data} />
      </div>
    </div>
  )
}
