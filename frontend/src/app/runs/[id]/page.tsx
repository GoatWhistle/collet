import { Suspense } from "react"
import { RunPage } from "@/features/run/shell/run-page"

export default async function Page({ params }: PageProps<"/runs/[id]">) {
  const { id } = await params
  return (
    <Suspense>
      <RunPage runId={id} />
    </Suspense>
  )
}
