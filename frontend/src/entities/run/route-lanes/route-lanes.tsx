import type { CSSProperties } from "react"
import { useTranslation } from "@/shared/i18n"
import { StatusBadge, Tile } from "@/shared/ui"
import { RiskBadge } from "../risk-badge/risk-badge"
import type { MachineRisk, RouteStep } from "../run.types"
import styles from "./route-lanes.module.css"

export interface RouteLanesProps {
  readonly steps: readonly RouteStep[]
  readonly risks: readonly MachineRisk[]
  readonly selected: string | null
  readonly onSelect?: ((number: string) => void) | undefined
}

function place(column: number, row?: number): CSSProperties {
  return { "--col": column, ...(row === undefined ? {} : { "--row": row }) } as CSSProperties
}

function lanesOf(steps: readonly RouteStep[]): string[] {
  const order: string[] = []
  for (const step of steps) if (!order.includes(step.machine_id)) order.push(step.machine_id)
  return order
}

interface StepCellProps {
  readonly step: RouteStep
  readonly moved: boolean
  readonly style: CSSProperties
  readonly pressed: boolean
  readonly onSelect: ((number: string) => void) | undefined
}

function StepCell({ step, moved, style, pressed, onSelect }: StepCellProps) {
  const { t } = useTranslation()
  const body = (
    <>
      <span className={styles.code}>{step.operation_id}</span>
      <span className={styles.name}>{step.name}</span>
      <span className={styles.meta}>
        <span className={styles.narrowMachine}>{step.machine_id}</span>
        {step.element_ids.length > 0 ? <span>{step.element_ids.join(" ")}</span> : null}
      </span>
      {moved ? <StatusBadge tone="accent" icon="next" label={t("run:route.moved")} /> : null}
    </>
  )
  return (
    <Tile
      tone={step.kind === "machining" ? "raised" : "sunken"}
      dashed={moved}
      pressed={onSelect === undefined ? undefined : pressed}
      onClick={onSelect === undefined ? undefined : () => onSelect(step.number)}
      style={style}
      className={styles.step}
    >
      {body}
    </Tile>
  )
}

export function RouteLanes({ steps, risks, selected, onSelect }: RouteLanesProps) {
  const { t } = useTranslation()
  const lanes = lanesOf(steps)
  const riskOf = new Map(risks.map((risk) => [risk.machine_id, risk]))
  return (
    <div className={styles.lanes} style={{ "--lanes": lanes.length } as CSSProperties}>
      <div className={styles.corner}>{t("run:route.number")}</div>
      {lanes.map((machine, index) => {
        const risk = riskOf.get(machine)
        return (
          <div key={machine} className={styles.head} style={place(index + 2)}>
            <span className={styles.machine}>{machine}</span>
            {risk === undefined ? null : (
              <RiskBadge level={risk.level} probability={risk.probability} />
            )}
          </div>
        )
      })}
      {steps.map((step, row) => {
        const column = lanes.indexOf(step.machine_id) + 2
        const previous = steps[row - 1]
        const moved = previous !== undefined && previous.machine_id !== step.machine_id
        return (
          <div key={step.number} className={styles.row}>
            <span className={styles.number} style={place(1, row + 2)}>
              {step.number}
            </span>
            {lanes.map((machine, index) =>
              index + 2 === column ? null : (
                <span key={machine} className={styles.track} style={place(index + 2, row + 2)} />
              ),
            )}
            <StepCell
              step={step}
              moved={moved}
              style={place(column, row + 2)}
              pressed={selected === step.number}
              onSelect={onSelect}
            />
          </div>
        )
      })}
    </div>
  )
}
