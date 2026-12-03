export type VoiceProblem =
  | "denied"
  | "microphone"
  | "busy"
  | "lost"
  | "silence"
  | "unavailable"
  | "failed"

export class VoiceError extends Error {
  readonly problem: VoiceProblem

  constructor(problem: VoiceProblem) {
    super(problem)
    this.name = "VoiceError"
    this.problem = problem
  }
}

const PROBLEM_BY_NAME: Readonly<Record<string, VoiceProblem>> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "microphone",
  OverconstrainedError: "microphone",
  NotReadableError: "busy",
  AbortError: "busy",
}

export function captureProblem(error: unknown): VoiceProblem {
  const name = error instanceof Error ? error.name : ""
  return PROBLEM_BY_NAME[name] ?? "failed"
}
