"use client"

import { AgentChain } from "./agent-chain"
import { ChecksSection } from "./checks-section"
import type { RunReport } from "./report"
import { TraceChain } from "./trace-chain"

export function RunAgents({ report }: { readonly report: RunReport }) {
  return (
    <div className="grid gap-10">
      <AgentChain agents={report.agents} />
      <TraceChain trace={report.trace} />
      <ChecksSection report={report} />
    </div>
  )
}
