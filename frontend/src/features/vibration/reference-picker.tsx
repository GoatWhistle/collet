"use client"

import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useT } from "@/lib/i18n"
import { recordingName } from "./recording-name"

export function ReferencePicker({
  names,
  value,
  onChange,
}: {
  readonly names: readonly string[]
  readonly value: string | null
  readonly onChange: (value: string) => void
}) {
  const { t } = useT()
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Label htmlFor="vibration-reference" className="shrink-0 font-normal text-muted-foreground">
        {t("vibration.reference")}
      </Label>
      <Select value={value ?? undefined} onValueChange={onChange}>
        <SelectTrigger id="vibration-reference" className="h-11 w-80 max-w-full min-w-0 md:h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {names.map((name) => (
            <SelectItem key={name} value={name}>
              {recordingName(name)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
