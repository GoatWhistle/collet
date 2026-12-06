"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useAnalyzeVibration } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import { type Analysis, compatible } from "./comparison"
import type { Upload } from "./use-comparison"

export function useUpload() {
  const { t } = useT()
  const analyze = useAnalyzeVibration()
  const [upload, setUpload] = useState<Upload | null>(null)
  const fail = (error: unknown) => toast.error(t(errorKey(error)))

  const compare = async (
    file: File,
    self: Analysis,
    reference: string | null,
    referenceAnalysis: Analysis | null,
  ) => {
    const peer =
      reference !== null && referenceAnalysis !== null && compatible(self, referenceAnalysis)
    setUpload({ file, self, versus: null, comparing: peer })
    if (!peer) return
    try {
      const versus = await analyze.mutateAsync({ file, norm: reference })
      setUpload({ file, self, versus, comparing: false })
    } catch (error) {
      setUpload({ file, self, versus: null, comparing: false })
      fail(error)
    }
  }

  const add = async (file: File, reference: string | null, referenceAnalysis: Analysis | null) => {
    try {
      const self = await analyze.mutateAsync({ file, norm: null })
      await compare(file, self, reference, referenceAnalysis)
    } catch (error) {
      fail(error)
    }
  }

  const rebase = (reference: string, referenceAnalysis: Analysis | null) => {
    if (upload !== null) void compare(upload.file, upload.self, reference, referenceAnalysis)
  }

  return { upload, busy: analyze.isPending, add, rebase }
}
