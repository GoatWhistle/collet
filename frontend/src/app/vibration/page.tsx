import { Suspense } from "react"
import { VibrationScreen } from "@/features/vibration"

export default function Page() {
  return (
    <Suspense>
      <VibrationScreen />
    </Suspense>
  )
}
