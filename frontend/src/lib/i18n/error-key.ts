import { ApiError } from "@/lib/api/client"
import { dictionaries, type MessageKey } from "./resources"

const API_CODES = new Set(Object.keys(dictionaries.en.errors.api))

export function errorKey(error: unknown): MessageKey {
  if (error instanceof ApiError) {
    if (API_CODES.has(error.code)) return `errors.api.${error.code}` as MessageKey
    return `errors.kind.${error.kind}` as MessageKey
  }
  return "errors.kind.network"
}
