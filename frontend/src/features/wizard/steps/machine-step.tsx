"use client"

import { PlusIcon, TriangleAlertIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { MachineDialog } from "@/components/forms/machine-dialog"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useCatalog } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { missingRoles } from "../coverage"
import { MachineTile } from "./machine-tile"

export interface MachineStepProps {
  readonly selected: readonly string[]
  readonly loads: Readonly<Record<string, number>>
  readonly stagger: boolean
  readonly onChange: (ids: readonly string[]) => void
  readonly onLoad: (id: string, value: number) => void
  readonly onFocus: (id: string | null) => void
}

export function MachineStep({
  selected,
  loads,
  stagger,
  onChange,
  onLoad,
  onFocus,
}: MachineStepProps) {
  const { t } = useT()
  const catalog = useCatalog()

  if (catalog.isError) return <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />
  if (catalog.data === undefined)
    return (
      <ul className="grid grid-cols-2 gap-3" aria-busy="true">
        {[0, 1, 2, 3, 4].map((key) => (
          <li key={key}>
            <Skeleton className="h-20 rounded-lg" />
          </li>
        ))}
      </ul>
    )

  const machines = catalog.data.machines
  const chosen = new Set(selected)
  const missing = missingRoles(machines, selected)
  const toggle = (id: string) =>
    onChange(chosen.has(id) ? selected.filter((item) => item !== id) : [...selected, id])

  return (
    <div className="grid gap-4">
      <ul className="grid grid-cols-2 gap-3">
        {machines.map((machine, index) => (
          <MachineTile
            key={machine.machine_id}
            machine={machine}
            order={index}
            stagger={stagger}
            selected={chosen.has(machine.machine_id)}
            load={loads[machine.machine_id] ?? machine.load_pct}
            onToggle={() => toggle(machine.machine_id)}
            onLoad={(value) => onLoad(machine.machine_id, value)}
            onFocus={onFocus}
          />
        ))}
        <motion.li
          layout
          initial={stagger ? { opacity: 0, y: 12 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: stagger ? 0.04 * machines.length : 0 }}
        >
          <MachineDialog onCreated={(id) => onChange([...selected.filter((s) => s !== id), id])}>
            <button
              type="button"
              className="flex min-h-20 w-full items-center justify-center gap-2 rounded-lg border border-dashed p-3.5 text-sm text-muted-foreground outline-none transition-colors duration-200 hover:border-signal/60 hover:bg-signal/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <PlusIcon className="size-4" aria-hidden="true" />
              {t("wizard.machines.add")}
            </button>
          </MachineDialog>
        </motion.li>
      </ul>
      <AnimatePresence initial={false}>
        {missing.length > 0 && (
          <motion.div
            key="missing"
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-start gap-3 rounded-lg border border-warning/25 bg-warning/8 px-4 py-3 text-sm"
          >
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <span className="grid gap-0.5">
              <span>{t("wizard.machines.missing")}</span>
              <span className="text-xs text-muted-foreground">
                {t("wizard.machines.lacking", {
                  roles: missing.map((role) => t(`wizard.machines.roles.${role}`)).join(", "),
                })}
              </span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
