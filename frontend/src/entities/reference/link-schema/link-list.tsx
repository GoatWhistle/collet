import { useTranslation } from "@/shared/i18n"
import { Icon } from "@/shared/ui"
import type { ColumnLinks } from "../reference.queries"
import { linkKey } from "./link-geometry"
import styles from "./link-list.module.css"
import { tableName } from "./table-name"

export interface LinkListProps {
  readonly data: ColumnLinks
}

export function LinkList({ data }: LinkListProps) {
  const { t } = useTranslation()
  return (
    <div className={styles.list}>
      {data.tables
        .filter((table) => data.links.some((link) => link.source_table === table.table_id))
        .map((table) => (
          <section key={table.table_id} className={styles.group}>
            <p className={styles.title}>
              <span className={styles.code}>{table.table_id}</span>
              <span>{tableName(t, table.name)}</span>
            </p>
            <ul className={styles.links}>
              {data.links
                .filter((link) => link.source_table === table.table_id)
                .map((link) => (
                  <li key={linkKey(link)} className={styles.link}>
                    <span className={styles.code}>{link.source_column}</span>
                    <Icon name="next" size="sm" label={t("reference:links.points")} />
                    <span className={styles.code}>
                      {`${link.target_table}.${link.target_column}`}
                    </span>
                    {link.many ? (
                      <span className={styles.many}>{t("reference:links.manyShort")}</span>
                    ) : null}
                  </li>
                ))}
            </ul>
          </section>
        ))}
    </div>
  )
}
