import { useTranslation } from "@/shared/i18n"
import { StatusBadge, Tile } from "@/shared/ui"
import type { RouteStep } from "../run.types"
import styles from "./flow-step.module.css"

export interface FlowStepProps {
  readonly step: RouteStep
  readonly movedFrom?: string | undefined
  readonly pressed: boolean
  readonly onSelect?: ((number: string) => void) | undefined
}

export function FlowStep({ step, movedFrom, pressed, onSelect }: FlowStepProps) {
  const { t } = useTranslation()
  return (
    <Tile
      pressed={onSelect === undefined ? undefined : pressed}
      onClick={onSelect === undefined ? undefined : () => onSelect(step.number)}
      className={styles.step}
    >
      <span className={styles.line}>
        <span className={styles.number}>{step.number}</span>
        <span className={styles.name}>{step.name}</span>
      </span>
      {movedFrom === undefined ? null : (
        <StatusBadge
          tone="accent"
          icon="next"
          label={
            movedFrom === "" ? t("run:flow.added") : t("run:flow.movedFrom", { machine: movedFrom })
          }
        />
      )}
    </Tile>
  )
}
