"use client"

import { AgentChain } from "./agent-chain"
import { ChecksSection } from "./checks-section"
import { RepairsList } from "./repairs-list"
import type { RunReport } from "./report"
import { TraceChain } from "./trace-chain"

export function RunAgents({ report }: { readonly report: RunReport }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-12">
      <AgentChain agents={report.agents} />
      <TraceChain trace={report.trace} />
      <div className="grid gap-10">
        <ChecksSection checks={report.checks} />
        <RepairsList repairs={report.repairs} />
      </div>
    </div>
  )
}
