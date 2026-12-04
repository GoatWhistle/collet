"use client"

import {
  ChevronDownIcon,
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
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { documentUrl } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { type DocumentInfo, extensionOf, fileLabel, kilobytes, sortFiles } from "./files"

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
}

export function DownloadMenu({ runId, files }: DownloadMenuProps) {
  const { t, locale } = useT()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="lg" className="max-sm:h-11" disabled={files.length === 0}>
          {t("documents.files.menu")}
          <ChevronDownIcon data-icon="inline-end" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t("documents.files.title")}
        </DropdownMenuLabel>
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
                <span className="font-mono text-xs text-muted-foreground">
                  {extension} {kilobytes(locale, file.size_bytes)} {t("common.units.kb")}
                </span>
              </a>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
