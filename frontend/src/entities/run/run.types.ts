import type { useRunMessages } from "./dialog.queries"
import type {
  useRun,
  useRunBriefing,
  useRunComparison,
  useRunDocuments,
  useRunGeometry,
  useRuns,
} from "./run.queries"

type DataOf<Hook> = Hook extends (...args: never[]) => { data: infer D } ? NonNullable<D> : never

export type RunReport = DataOf<typeof useRun>
export type RouteStep = RunReport["steps"][number]
export type OperationCard = RunReport["cards"][number]
export type TransitionPlan = OperationCard["transitions"][number]
export type ControlRow = OperationCard["controls"][number]
export type MachineRisk = RunReport["forecast"]["risks"][number]
export type ElementMatch = RunReport["geometry"]["matches"][number]
export type AgentStep = RunReport["agents"][number]
export type Question = RunReport["questions"][number]
export type Requirement = RunReport["requirements"][number]
export type BlockedOperation = RunReport["blocked"][number]
export type PartGeometry = DataOf<typeof useRunGeometry>
export type RunSummary = DataOf<typeof useRuns>["runs"][number]
export type RunDocument = DataOf<typeof useRunDocuments>["documents"][number]
export type RouteBriefing = NonNullable<DataOf<typeof useRunBriefing>["briefing"]>
export type RunComparison = DataOf<typeof useRunComparison>
export type Availability = Record<string, boolean>
export type RunMode = "auto" | "interactive"
export type Decision = RunReport["decisions"][number]
export type DecisionOption = Decision["options"][number]
export type CheckResult = RunReport["checks"][number]
export type RepairEvent = RunReport["repairs"][number]
export type DirectiveOutcome = RunReport["directives"][number]
export type PlanMessage = DataOf<typeof useRunMessages>["messages"][number]

export interface UploadFiles {
  readonly step: File
  readonly requirements: File
  readonly task: File
  readonly readings: File | null
  readonly availability: File | null
  readonly mode: RunMode
}

export function documentUrl(runId: string, kind: string): string {
  return `/api/v1/runs/${encodeURIComponent(runId)}/documents/${encodeURIComponent(kind)}`
}
