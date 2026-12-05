import type { RunReport } from "@/lib/api"

export type { RunReport }
export type Check = RunReport["checks"][number]
export type Repair = RunReport["repairs"][number]
export type AgentRun = RunReport["agents"][number]
export type TraceEntry = RunReport["trace"][number]
