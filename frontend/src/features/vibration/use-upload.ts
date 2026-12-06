"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useAnalyzeVibration } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import type { Analysis } from "./analysis"

export function useUpload() {
  const { t } = useT()
  const analyze = useAnalyzeVibration()
  const [upload, setUpload] = useState<Analysis | null>(null)

  const add = async (file: File) => {
    try {
      setUpload(await analyze.mutateAsync(file))
    } catch (error) {
      toast.error(t(errorKey(error)))
    }
  }

  return { upload, busy: analyze.isPending, add }
}
