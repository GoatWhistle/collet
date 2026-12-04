import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, type components, unwrap } from "@/shared/api"

export type ForecastModel = components["schemas"]["ModelResponse"]
export type ModelMetrics = components["schemas"]["MetricsSchema"]
export type ModelWeight = components["schemas"]["WeightSchema"]
export type TestPoint = components["schemas"]["TestPointSchema"]
export type MachineReading = components["schemas"]["ReadingSchema"]
export type MachineEvent = components["schemas"]["EventSchema"]

export const forecastKeys = {
  model: ["forecast", "model"] as const,
  readings: (machine: string) => ["forecast", "readings", machine] as const,
}

export function useForecastModel() {
  return useQuery({
    queryKey: forecastKeys.model,
    queryFn: ({ signal }) => unwrap(api.GET("/api/v1/forecast/model", { signal })),
  })
}

export function useTrainModel() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.POST("/api/v1/forecast/train")),
    onSuccess: (model) => client.setQueryData(forecastKeys.model, model),
  })
}

export function useReadings(machine: string) {
  return useQuery({
    queryKey: forecastKeys.readings(machine),
    queryFn: ({ signal }) =>
      unwrap(api.GET("/api/v1/forecast/readings", { params: { query: { machine } }, signal })),
    enabled: machine !== "",
    staleTime: Number.POSITIVE_INFINITY,
  })
}
