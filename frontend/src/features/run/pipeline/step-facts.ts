import type { RunReport } from "@/lib/api"
import type { Reason as Cause } from "@/lib/i18n"

export interface Reason {
  readonly machines: string[]
  readonly detail: Cause
}

interface Part {
  readonly machine: string | null
  readonly detail: Cause
}

function grouped(parts: readonly Part[]): Reason[] {
  const result = new Map<string, Reason>()
  for (const part of parts) {
    const key = JSON.stringify([part.detail.code, part.detail.params, part.detail.causes])
    const known = result.get(key)
    if (known === undefined)
      result.set(key, {
        detail: part.detail,
        machines: part.machine === null ? [] : [part.machine],
      })
    else if (part.machine !== null) known.machines.push(part.machine)
  }
  return [...result.values()]
}

export function groupReasons(reason: Cause): Reason[] {
  if (reason.code !== "no_eligible_machine") return grouped([{ machine: null, detail: reason }])
  return grouped(
    (reason.causes ?? []).map((cause) => ({
      machine: cause.params.machine ?? null,
      detail: cause.causes?.[0] ?? cause,
    })),
  )
}

export function alternatives(step: RunReport["steps"][number]): Reason[] {
  return grouped(
    step.candidates.flatMap((candidate) =>
      candidate.machine_id !== step.machine_id && candidate.rejected_because != null
        ? [{ machine: candidate.machine_id, detail: candidate.rejected_because }]
        : [],
    ),
  )
}
