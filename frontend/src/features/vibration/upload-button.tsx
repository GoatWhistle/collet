"use client"

import { UploadIcon } from "lucide-react"
import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useT } from "@/lib/i18n"

export function UploadButton({
  busy,
  onFile,
}: {
  readonly busy: boolean
  readonly onFile: (file: File) => void
}) {
  const { t } = useT()
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".dat"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file !== undefined) onFile(file)
          event.target.value = ""
        }}
      />
      <Button
        variant="secondary"
        size="lg"
        className="h-11 px-4"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? <Spinner /> : <UploadIcon aria-hidden="true" />}
        {t("vibration.upload")}
      </Button>
    </>
  )
}
