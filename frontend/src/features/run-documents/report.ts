import type { useRun, useRunDocuments } from "@/lib/api"

export type RunReport = NonNullable<ReturnType<typeof useRun>["data"]>
export type RouteStepData = RunReport["steps"][number]
export type BlockedOperation = RunReport["blocked"][number]
export type OperationCardData = RunReport["cards"][number]
export type ControlRow = OperationCardData["controls"][number]
export type TransitionPlan = OperationCardData["transitions"][number]
export type CuttingMode = NonNullable<TransitionPlan["mode"]>
export type Resource = TransitionPlan["workholding"][number]
export type DocumentInfo = NonNullable<
  ReturnType<typeof useRunDocuments>["data"]
>["documents"][number]
