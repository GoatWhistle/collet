import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, unwrap } from "@/shared/api"
import { runKeys } from "./run.queries"

export const dialogKeys = {
  messages: (id: string) => ["runs", "messages", id] as const,
}

export function useRunMessages(runId: string) {
  return useQuery({
    queryKey: dialogKeys.messages(runId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/runs/{run_id}/messages", {
          params: { path: { run_id: runId } },
          signal,
        }),
      ),
  })
}

export function useSendMessage(runId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (text: string) =>
      unwrap(
        api.POST("/api/v1/runs/{run_id}/messages", {
          params: { path: { run_id: runId } },
          body: { text },
        }),
      ),
    onSuccess: async (turn) => {
      await client.invalidateQueries({ queryKey: ["runs", "messages"] })
      if (turn.run_id !== runId) await client.invalidateQueries({ queryKey: runKeys.list })
    },
  })
}

export function useAnswerDecision(runId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: { readonly decisionId: string; readonly optionId: string }) =>
      unwrap(
        api.POST("/api/v1/runs/{run_id}/decisions", {
          params: { path: { run_id: runId } },
          body: { decision_id: input.decisionId, option_id: input.optionId },
        }),
      ),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: runKeys.detail(runId) }),
        client.invalidateQueries({ queryKey: runKeys.documents(runId) }),
        client.invalidateQueries({ queryKey: runKeys.list }),
        client.invalidateQueries({ queryKey: ["runs", "messages"] }),
      ])
    },
  })
}
