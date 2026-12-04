import { useState } from "react"
import { AgentDetail, AgentGraph, type AgentName, type RunReport } from "@/entities/run"
import { useTranslation } from "@/shared/i18n"
import { Card } from "@/shared/ui"
import styles from "./run-page.module.css"

export interface AgentsSectionProps {
  readonly report: RunReport
}

export function AgentsSection({ report }: AgentsSectionProps) {
  const { t } = useTranslation()
  const [agent, setAgent] = useState<AgentName>("route")
  return (
    <div className={styles.split}>
      <Card title={t("run:agents.title")} description={t("run:agents.description")}>
        <AgentGraph steps={report.agents} selected={agent} onSelect={setAgent} />
      </Card>
      <Card
        title={t(`run:agents.${agent}.name`)}
        description={t(`run:agents.${agent}.role`)}
        aria-live="polite"
      >
        <AgentDetail steps={report.agents.filter((step) => step.agent === agent)} />
      </Card>
    </div>
  )
}
