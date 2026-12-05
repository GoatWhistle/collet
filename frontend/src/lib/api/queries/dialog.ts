"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api, unwrap } from "../client"
import { keys } from "./keys"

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
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.run(id) }),
        client.invalidateQueries({ queryKey: keys.runDocuments(id) }),
      ]),
  })
}
