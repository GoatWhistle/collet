"use client"

import { AgentChain } from "./agent-chain"
import { ChecksSection } from "./checks-section"
import { RepairsList } from "./repairs-list"
import type { RunReport } from "./report"
import { TraceChain } from "./trace-chain"

export function RunAgents({ report }: { readonly report: RunReport }) {
  return (
    <div className="grid gap-10">
      <AgentChain agents={report.agents} />
      <TraceChain trace={report.trace} />
      <div className="grid gap-10">
        <ChecksSection checks={report.checks} />
        <RepairsList report={report} />
      </div>
    </div>
  )
}
