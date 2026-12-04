import type { useReadings, useRun } from "@/lib/api"

export type RunReport = NonNullable<ReturnType<typeof useRun>["data"]>
export type Risk = RunReport["forecast"]["risks"][number]
export type Check = RunReport["checks"][number]
export type Repair = RunReport["repairs"][number]
export type Reading = NonNullable<ReturnType<typeof useReadings>["data"]>["readings"][number]
