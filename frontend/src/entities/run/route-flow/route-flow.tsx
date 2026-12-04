import type { ReactNode } from "react"
import { useFormatters, useTranslation } from "@/shared/i18n"
import { Icon, type IconName, StatusBadge, Tile } from "@/shared/ui"
import { FlowStep } from "../flow-step/flow-step"
import { blockedReasons } from "../reason-text/reason-text"
import { RiskBadge } from "../risk-badge/risk-badge"
import type { BlockedOperation, MachineRisk, RouteStep, RunReport } from "../run.types"
import styles from "./route-flow.module.css"

export interface RouteFlowProps {
  readonly task: RunReport["task"]
  readonly steps: readonly RouteStep[]
  readonly blocked: readonly BlockedOperation[]
  readonly risks: readonly MachineRisk[]
  readonly selected?: string | null | undefined
  readonly changed?: ReadonlyMap<string, string> | undefined
  readonly onSelect?: ((number: string) => void) | undefined
}

interface Group {
  readonly key: string
  readonly machine: string
  readonly workplace: string
  readonly kind: string
  readonly steps: RouteStep[]
}

const KIND_ICON: Readonly<Record<string, IconName>> = {
  machining: "tool",
  transport: "transport",
  control: "control",
}

function groupsOf(steps: readonly RouteStep[]): Group[] {
  const groups: Group[] = []
  for (const step of steps) {
    const last = groups.at(-1)
    if (last !== undefined && last.machine === step.machine_id) last.steps.push(step)
    else
      groups.push({
        key: step.number,
        machine: step.machine_id,
        workplace: step.workplace,
        kind: step.kind,
        steps: [step],
      })
  }
  return groups
}

function Arrow() {
  return (
    <span className={styles.arrow} aria-hidden="true">
      <Icon name="next" />
    </span>
  )
}

function Endpoint({ icon, title, lines }: { icon: IconName; title: string; lines: string[] }) {
  return (
    <Tile tone="sunken" className={styles.endpoint}>
      <span className={styles.head}>
        <Icon name={icon} />
        <span className={styles.title}>{title}</span>
      </span>
      {lines.map((line) => (
        <span key={line} className={styles.meta}>
          {line}
        </span>
      ))}
    </Tile>
  )
}

function Stage({ first, children }: { readonly first: boolean; readonly children: ReactNode }) {
  return (
    <li className={styles.stage}>
      {first ? null : <Arrow />}
      {children}
    </li>
  )
}

export function RouteFlow(props: RouteFlowProps) {
  const { task, steps, blocked, risks, selected, changed, onSelect } = props
  const { t } = useTranslation()
  const format = useFormatters()
  const riskOf = new Map(risks.map((risk) => [risk.machine_id, risk]))
  const size = (mm: readonly number[]) =>
    t("run:flow.size", { size: mm.map((v) => format.number(v, 0)).join(" × ") })
  return (
    <div className={styles.canvas}>
      <ol className={styles.flow} aria-label={t("run:flow.label")}>
        <Stage first>
          <Endpoint
            icon="blank"
            title={t("run:flow.blank")}
            lines={[size(task.blank_mm), task.material]}
          />
        </Stage>
        {groupsOf(steps).map((group) => {
          const risk = riskOf.get(group.machine)
          return (
            <Stage key={group.key} first={false}>
              <Tile tone="sunken" className={styles.group}>
                <span className={styles.head}>
                  <Icon name={KIND_ICON[group.kind] ?? "tool"} />
                  <span className={styles.machine}>{group.machine}</span>
                  {risk === undefined ? null : (
                    <RiskBadge level={risk.level} probability={risk.probability} />
                  )}
                </span>
                <span className={styles.meta}>{group.workplace}</span>
                <ol className={styles.chain}>
                  {group.steps.map((step) => (
                    <li key={step.number} className={styles.link}>
                      <FlowStep
                        step={step}
                        movedFrom={changed?.get(step.operation_id)}
                        pressed={selected === step.number}
                        onSelect={onSelect}
                      />
                    </li>
                  ))}
                </ol>
              </Tile>
            </Stage>
          )
        })}
        <Stage first={false}>
          <Endpoint
            icon="part"
            title={t("run:flow.part")}
            lines={[`${task.part_id} ${task.name}`, size(task.part_mm)]}
          />
        </Stage>
      </ol>
      {blocked.length > 0 ? (
        <Tile tone="sunken" dashed className={styles.blocked}>
          <StatusBadge tone="danger" icon="blocked" label={t("run:flow.blocked")} />
          <ul className={styles.blockedList}>
            {blocked.map((b) => (
              <li key={b.operation_id} className={styles.link}>
                <Tile dashed className={styles.blockedStep}>
                  <span className={styles.title}>{`${b.operation_id} ${b.name}`}</span>
                  {blockedReasons(t, b.reason).map((line) => (
                    <span key={line} className={styles.meta}>
                      {line}
                    </span>
                  ))}
                </Tile>
              </li>
            ))}
          </ul>
        </Tile>
      ) : null}
    </div>
  )
}
