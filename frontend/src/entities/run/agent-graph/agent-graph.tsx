import { useFormatters, useTranslation } from "@/shared/i18n"
import { Icon, Tile } from "@/shared/ui"
import type { AgentStep } from "../run.types"
import styles from "./agent-graph.module.css"
import { type AgentName, metricLabel } from "./agent-text"

export interface AgentGraphProps {
  readonly steps: readonly AgentStep[]
  readonly selected: AgentName | null
  readonly onSelect: (agent: AgentName) => void
}

const COLUMNS: readonly (readonly AgentName[])[] = [
  ["requirements", "geometry", "forecast"],
  ["route", "transitions", "verifier"],
  ["documents"],
]

interface NodeProps {
  readonly agent: AgentName
  readonly runs: readonly AgentStep[]
  readonly selected: boolean
  readonly onSelect: (agent: AgentName) => void
}

function AgentNode({ agent, runs, selected, onSelect }: NodeProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const last = runs[runs.length - 1]
  const total = runs.reduce((sum, step) => sum + step.duration_ms, 0)
  return (
    <Tile pressed={selected} onClick={() => onSelect(agent)}>
      <span className={styles.title} data-done={last !== undefined}>
        <Icon name={last === undefined ? "dot" : "success"} size="sm" />
        {t(`run:agents.${agent}.name`)}
      </span>
      <span className={styles.role}>{t(`run:agents.${agent}.role`)}</span>
      <span className={styles.facts}>
        <span>{t("run:agents.duration", { value: format.integer(total) })}</span>
        {runs.length > 1 ? <span>{t("run:agents.iterations", { count: runs.length })}</span> : null}
      </span>
      {last === undefined ? null : (
        <span className={styles.metrics}>
          {last.metrics.slice(0, 2).map(([key, value]) => (
            <span key={key}>
              {metricLabel(t, key ?? "")} <strong>{value}</strong>
            </span>
          ))}
        </span>
      )}
    </Tile>
  )
}

export function AgentGraph({ steps, selected, onSelect }: AgentGraphProps) {
  const { t } = useTranslation()
  return (
    <div className={styles.graph}>
      {COLUMNS.map((column, index) => (
        <div key={column.join()} className={styles.column} data-loop={column.includes("route")}>
          {index > 0 ? <Icon name="next" size="lg" className={styles.arrow} /> : null}
          <div className={styles.stack}>
            {column.map((agent) => (
              <AgentNode
                key={agent}
                agent={agent}
                runs={steps.filter((step) => step.agent === agent)}
                selected={selected === agent}
                onSelect={onSelect}
              />
            ))}
            {column.includes("route") ? (
              <span className={styles.loop}>
                <Icon name="retry" size="sm" />
                {t("run:agents.loop")}
              </span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  )
}
