import { useTranslation } from "@/shared/i18n"
import { Tile } from "@/shared/ui"
import { blockedReasons } from "../reason-text/reason-text"
import type { BlockedOperation } from "../run.types"
import styles from "./blocked-list.module.css"

export interface BlockedListProps {
  readonly operations: readonly BlockedOperation[]
}

export function BlockedList({ operations }: BlockedListProps) {
  const { t } = useTranslation()
  return (
    <ul className={styles.list}>
      {operations.map((operation) => (
        <li key={operation.operation_id} className={styles.item}>
          <Tile dashed className={styles.step}>
            <span className={styles.title}>{`${operation.operation_id} ${operation.name}`}</span>
            {blockedReasons(t, operation.reason).map((line) => (
              <span key={line} className={styles.meta}>
                {line}
              </span>
            ))}
          </Tile>
        </li>
      ))}
    </ul>
  )
}
