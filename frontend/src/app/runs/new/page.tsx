import { Suspense } from "react"
import { RunWizard } from "@/features/wizard"

export default function NewRunPage() {
  return (
    <Suspense>
      <RunWizard />
    </Suspense>
  )
}
