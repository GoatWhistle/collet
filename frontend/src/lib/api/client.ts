import createClient from "openapi-fetch"
import type { components, paths } from "./schema.gen"

export type Schemas = components["schemas"]

export const api = createClient<paths>({ baseUrl: "" })

export type ErrorKind = "network" | "server" | "client" | "not_found"

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly kind: ErrorKind

  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
    this.kind =
      status === 0 ? "network" : status === 404 ? "not_found" : status >= 500 ? "server" : "client"
  }
}

function codeOf(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: unknown }).code
    if (typeof code === "string") return code
  }
  return "unknown"
}

interface Result<T> {
  readonly data?: T
  readonly error?: unknown
  readonly response: Response
}

export async function unwrap<T>(request: Promise<Result<T>>): Promise<T> {
  let result: Result<T>
  try {
    result = await request
  } catch {
    throw new ApiError(0, "network")
  }
  if (result.error !== undefined || result.data === undefined)
    throw new ApiError(result.response.status, codeOf(result.error))
  return result.data
}

export async function send<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch {
    throw new ApiError(0, "network")
  }
  const body: unknown = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, codeOf(body))
  return body as T
}
