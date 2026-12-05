"use client"

import {
  ChevronDownIcon,
  DownloadIcon,
  FileArchiveIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { documentUrl } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import { type DocumentInfo, extensionOf, fileLabel, sortFiles } from "./files"

const ICONS = {
  DOCX: FileTextIcon,
  XLSX: FileSpreadsheetIcon,
  ZIP: FileArchiveIcon,
} as const

function FileGlyph({ extension }: { readonly extension: string }) {
  const Icon = ICONS[extension as keyof typeof ICONS] ?? FileIcon
  return <Icon className="text-muted-foreground" aria-hidden="true" />
}

export interface DownloadMenuProps {
  readonly runId: string
  readonly files: readonly DocumentInfo[]
  readonly error: Error | null
  readonly onRetry: () => void
}

export function DownloadMenu({ runId, files, error, onRetry }: DownloadMenuProps) {
  const { t } = useT()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-10 max-sm:size-11 max-sm:px-0"
          disabled={files.length === 0 && error === null}
        >
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("common.actions.download")}</span>
          <ChevronDownIcon data-icon="inline-end" aria-hidden="true" className="max-sm:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)]">
        {error !== null && (
          <>
            <p role="alert" className="px-2 py-1.5 text-sm text-destructive">
              {t(errorKey(error))}
            </p>
            <DropdownMenuItem onSelect={onRetry}>{t("common.actions.retry")}</DropdownMenuItem>
          </>
        )}
        {sortFiles(files).map((file) => {
          const label = fileLabel(file.kind)
          const extension = extensionOf(file.filename)
          return (
            <DropdownMenuItem key={file.kind} asChild className="gap-3 py-2">
              <a href={documentUrl(runId, file.kind)} download={file.filename}>
                <FileGlyph extension={extension} />
                <span className="min-w-0 flex-1 truncate">
                  {label === null ? file.filename : t(label)}
                </span>
              </a>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
