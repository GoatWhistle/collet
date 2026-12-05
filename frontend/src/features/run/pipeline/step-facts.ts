import type { RunReport } from "@/lib/api"

export interface Reason {
  readonly machines: string[]
  readonly detail: string
}

interface Part {
  readonly machine: string | null
  readonly detail: string
}

function grouped(parts: readonly Part[]): Reason[] {
  const result = new Map<string, Reason>()
  for (const part of parts) {
    const known = result.get(part.detail)
    if (known === undefined)
      result.set(part.detail, {
        detail: part.detail,
        machines: part.machine === null ? [] : [part.machine],
      })
    else if (part.machine !== null) known.machines.push(part.machine)
  }
  return [...result.values()]
}

export function groupReasons(reason: string): Reason[] {
  return grouped(
    reason
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part !== "")
      .map((part) => {
        const match = /^([A-Z][A-Z0-9_-]*\d)\s*:\s*(.*)$/.exec(part)
        if (match === null) return { machine: null, detail: part }
        return { machine: match[1] ?? null, detail: (match[2] ?? "").trim() }
      }),
  )
}

export function alternatives(step: RunReport["steps"][number]): Reason[] {
  return grouped(
    step.candidates
      .filter(
        (candidate) =>
          candidate.machine_id !== step.machine_id && candidate.rejected_because !== null,
      )
      .map((candidate) => ({
        machine: candidate.machine_id,
        detail: candidate.rejected_because?.text ?? "",
      })),
  )
}
