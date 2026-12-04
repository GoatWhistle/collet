export const keys = {
  runs: ["runs"] as const,
  run: (id: string) => ["runs", id] as const,
  runGeometry: (id: string) => ["runs", id, "geometry"] as const,
  runDocuments: (id: string) => ["runs", id, "documents"] as const,
  runMessages: (id: string) => ["runs", id, "messages"] as const,
  runBriefing: (id: string) => ["runs", id, "briefing"] as const,
  parts: ["parts"] as const,
  part: (id: string) => ["parts", id] as const,
  partGeometry: (id: string) => ["parts", id, "geometry"] as const,
  catalog: ["catalog"] as const,
  readings: (machine: string) => ["readings", machine] as const,
  forecastModel: ["forecast", "model"] as const,
}
