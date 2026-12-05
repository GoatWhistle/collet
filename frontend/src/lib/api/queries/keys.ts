export const keys = {
  runs: ["runs"] as const,
  run: (id: string) => ["runs", id] as const,
  runGeometry: (id: string) => ["runs", id, "geometry"] as const,
  runDocuments: (id: string) => ["runs", id, "documents"] as const,
  runComparison: (base: string, other: string) => ["runs", other, "compare", base] as const,
  parts: ["parts"] as const,
  part: (id: string) => ["parts", id] as const,
  partGeometry: (id: string) => ["parts", id, "geometry"] as const,
  partTask: (id: string) => ["parts", id, "task"] as const,
  catalog: ["catalog"] as const,
  readings: (machine: string) => ["readings", machine] as const,
  forecastModel: ["forecast", "model"] as const,
}
