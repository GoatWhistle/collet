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

const SELF = "__self__"

export function NormPicker({
  names,
  value,
  onChange,
}: {
  readonly names: readonly string[]
  readonly value: string | null
  readonly onChange: (value: string | null) => void
}) {
  const { t } = useT()
  return (
    <div className="grid gap-2">
      <Label htmlFor="vibration-norm">{t("vibration.norm.pick")}</Label>
      <Select value={value ?? SELF} onValueChange={(next) => onChange(next === SELF ? null : next)}>
        <SelectTrigger id="vibration-norm" className="h-11 w-full min-w-0 md:h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SELF}>{t("vibration.norm.self")}</SelectItem>
          {names.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
