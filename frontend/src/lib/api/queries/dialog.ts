"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, unwrap } from "../client"
import { keys } from "./keys"

export function useRunMessages(id: string) {
  return useQuery({
    queryKey: keys.runMessages(id),
    queryFn: () =>
      unwrap(api.GET("/api/v1/runs/{run_id}/messages", { params: { path: { run_id: id } } })),
  })
}

export function useSendMessage(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (text: string) =>
      unwrap(
        api.POST("/api/v1/runs/{run_id}/messages", {
          params: { path: { run_id: id } },
          body: { text },
        }),
      ),
    onSuccess: (turn) => {
      client.setQueryData(keys.runMessages(id), { messages: turn.messages })
      if (turn.run_id !== id)
        client.setQueryData(keys.runMessages(turn.run_id), { messages: turn.messages })
      return client.invalidateQueries({ queryKey: keys.run(turn.run_id) })
    },
  })
}

export function useAnswerDecision(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (answer: { readonly decision_id: string; readonly option_id: string }) =>
      unwrap(
        api.POST("/api/v1/runs/{run_id}/decisions", {
          params: { path: { run_id: id } },
          body: answer,
        }),
      ),
    onSuccess: (turn) => {
      client.setQueryData(keys.runMessages(id), { messages: turn.messages })
      return Promise.all([
        client.invalidateQueries({ queryKey: keys.run(id) }),
        client.invalidateQueries({ queryKey: keys.runDocuments(id) }),
      ])
    },
  })
}

export function useBriefing(id: string) {
  return useQuery({
    queryKey: keys.runBriefing(id),
    queryFn: () =>
      unwrap(api.GET("/api/v1/runs/{run_id}/briefing", { params: { path: { run_id: id } } })),
  })
}

export function useCreateBriefing(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () =>
      unwrap(api.POST("/api/v1/runs/{run_id}/briefing", { params: { path: { run_id: id } } })),
    onSuccess: (data) => client.setQueryData(keys.runBriefing(id), data),
  })
}
