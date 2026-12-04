import type { NextRequest } from "next/server"

const UPSTREAM = process.env.API_UPSTREAM ?? "http://localhost:8000"
const DROPPED_REQUEST = ["host", "connection", "content-length", "accept-encoding"]
const DROPPED_RESPONSE = ["content-encoding", "content-length", "transfer-encoding", "connection"]

async function forward(
  request: NextRequest,
  context: RouteContext<"/api/[...path]">,
): Promise<Response> {
  const { path } = await context.params
  const target = new URL(`/api/${path.join("/")}${request.nextUrl.search}`, UPSTREAM)
  const headers = new Headers(request.headers)
  for (const name of DROPPED_REQUEST) headers.delete(name)
  const hasBody = request.method !== "GET" && request.method !== "HEAD"
  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    redirect: "manual",
    cache: "no-store",
    ...(hasBody ? { body: request.body, duplex: "half" } : {}),
  }
  try {
    const response = await fetch(target, init)
    const outgoing = new Headers(response.headers)
    for (const name of DROPPED_RESPONSE) outgoing.delete(name)
    return new Response(response.body, { status: response.status, headers: outgoing })
  } catch {
    return Response.json(
      { code: "server_unavailable", message: "backend is not reachable" },
      { status: 503 },
    )
  }
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST, forward as PUT }
