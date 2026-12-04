"use client"

import { useQuery } from "@tanstack/react-query"
import { ApiError } from "../client"
import { keys } from "./keys"
import { documentUrl } from "./runs"

async function loadBlob(url: string): Promise<Blob> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new ApiError(0, "network")
  }
  if (!response.ok) throw new ApiError(response.status, "unknown")
  return response.blob()
}

export function useDocumentBlob(runId: string, kind: string, enabled = true) {
  return useQuery({
    queryKey: [...keys.runDocuments(runId), kind, "blob"],
    enabled,
    queryFn: () => loadBlob(documentUrl(runId, kind)),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 5 * 60 * 1000,
  })
}
