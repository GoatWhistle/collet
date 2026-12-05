"use client"

import { FileIcon, UploadIcon, XIcon } from "lucide-react"
import { motion } from "motion/react"
import { type DragEvent, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface FileDropProps {
  readonly label: string
  readonly accept: string
  readonly file: File | null
  readonly onChange: (file: File | null) => void
  readonly hint?: string
  readonly invalid?: boolean
  readonly labelHidden?: boolean
}

export function FileDrop({
  label,
  accept,
  file,
  onChange,
  hint,
  invalid = false,
  labelHidden = false,
}: FileDropProps) {
  const { t, locale } = useT()
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const [over, setOver] = useState(false)

  const drop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setOver(false)
    const next = event.dataTransfer.files.item(0)
    if (next !== null) onChange(next)
  }

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={labelHidden ? "sr-only" : "text-sm font-medium"}>
        {label}
      </label>
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => onChange(event.target.files?.item(0) ?? null)}
      />
      <div className="relative">
        <motion.button
          type="button"
          layout
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          aria-invalid={invalid}
          className={cn(
            "flex min-h-20 items-center gap-4 rounded-lg border border-dashed border-line-loud bg-sunken/50 px-4 py-3 text-left transition-colors duration-(--duration-fast)",
            "hover:border-signal/60 hover:bg-signal/5 aria-invalid:border-destructive",
            over && "border-signal bg-signal/10",
            file !== null && "border-solid bg-card pr-14",
          )}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-md border border-line-strong bg-surface-3 inset-shadow-bevel">
            {file === null ? (
              <UploadIcon className="size-4" />
            ) : (
              <FileIcon className="size-4 text-signal-ink" />
            )}
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className="truncate text-sm">
              {file === null ? t("forms.file.drop") : file.name}
            </span>
            <span className="text-xs text-muted-foreground">
              {file === null
                ? hint
                : `${formatNumber(locale, file.size / 1024, 1)} ${t("common.units.kb")}`}
            </span>
          </span>
        </motion.button>
        {file !== null && (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground"
            aria-label={t("forms.file.remove")}
            title={t("forms.file.remove")}
            onClick={() => onChange(null)}
          >
            <XIcon />
          </Button>
        )}
      </div>
    </div>
  )
}
