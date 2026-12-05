"use client"

import { FileUpIcon } from "lucide-react"
import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export function RecordingList({
  names,
  active,
  uploaded,
  onSelect,
}: {
  readonly names: readonly string[]
  readonly active: string | null
  readonly uploaded: string | null
  readonly onSelect: (name: string) => void
}) {
  const { t } = useT()
  if (names.length === 0 && uploaded === null)
    return <p className="text-sm text-muted-foreground">{t("vibration.empty")}</p>
  return (
    <nav aria-label={t("vibration.recordings")} className="grid gap-1">
      {uploaded !== null && <Row name={uploaded} active onSelect={() => undefined} icon />}
      {names.map((name) => (
        <Row key={name} name={name} active={name === active} onSelect={() => onSelect(name)} />
      ))}
    </nav>
  )
}

function Row({
  name,
  active,
  onSelect,
  icon = false,
}: {
  readonly name: string
  readonly active: boolean
  readonly onSelect: () => void
  readonly icon?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "true" : undefined}
      className={cn(
        "relative flex min-h-11 items-center gap-2 rounded-md px-3 py-2 text-left text-sm [overflow-wrap:anywhere] text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground",
        active && "text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId="vibration-active"
          className="absolute inset-0 rounded-md border border-signal/50 bg-surface-3/80 inset-shadow-bevel"
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        />
      )}
      {icon && (
        <FileUpIcon className="relative size-4 shrink-0 text-signal-ink" aria-hidden="true" />
      )}
      <span className="relative min-w-0">{name}</span>
    </button>
  )
}
