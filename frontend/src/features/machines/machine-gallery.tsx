"use client"

import { PlusIcon, ServerOffIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useMemo, useState } from "react"
import { MachineDialog } from "@/components/forms/machine-dialog"
import { ErrorState } from "@/components/states/error-state"
import { Button } from "@/components/ui/button"
import { useCatalog } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { GalleryPort } from "./gallery-port"
import { GallerySkeleton } from "./gallery-skeleton"
import { MachineCard } from "./machine-card"
import { useFresh, useStagger } from "./use-fresh"
import { useMachineActions } from "./use-machine-actions"
import { useWebgl } from "./use-webgl"

const EASE = [0.22, 1, 0.36, 1] as const

function AddButton({ onCreated }: { readonly onCreated: (id: string) => void }) {
  const { t } = useT()
  return (
    <MachineDialog onCreated={onCreated}>
      <Button size="lg" className="h-11 px-4">
        <PlusIcon />
        {t("machines.add")}
      </Button>
    </MachineDialog>
  )
}

export function MachineGallery() {
  const { t } = useT()
  useDocumentTitle("machines.title")
  const catalog = useCatalog()
  const webgl = useWebgl()
  const actions = useMachineActions()
  const [hovered, setHovered] = useState<string | null>(null)
  const machines = useMemo(() => catalog.data?.machines ?? [], [catalog.data])
  const ids = useMemo(() => machines.map((machine) => machine.machine_id), [machines])
  const [fresh, setFresh] = useFresh("machine", ids)
  const delay = useStagger(ids, catalog.isSuccess)

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 pt-10 pb-16 md:px-8 md:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            {t("machines.title")}
          </h1>
          <p className="text-muted-foreground">
            {catalog.data === undefined
              ? t("machines.lead")
              : t("machines.count", { count: machines.length })}
          </p>
        </div>
        <AddButton onCreated={setFresh} />
      </header>
      {catalog.isPending && <GallerySkeleton />}
      {catalog.isError && <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />}
      {catalog.isSuccess && machines.length === 0 && (
        <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed p-10 text-center">
          <div className="grid justify-items-center gap-3">
            <ServerOffIcon className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">{t("machines.empty.title")}</p>
            <p className="max-w-xs text-sm text-muted-foreground">{t("machines.empty.body")}</p>
          </div>
        </div>
      )}
      {machines.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={true} mode="popLayout">
            {machines.map((machine, index) => (
              <motion.li
                key={machine.machine_id}
                id={`machine-${machine.machine_id}`}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
                transition={{
                  duration: 0.28,
                  ease: EASE,
                  delay: delay(machine.machine_id, index),
                  layout: { duration: 0.28, ease: EASE },
                }}
              >
                <MachineCard
                  machine={machine}
                  index={index}
                  webgl={webgl === true}
                  hot={hovered === machine.machine_id}
                  dim={hovered !== null && hovered !== machine.machine_id}
                  fresh={fresh === machine.machine_id}
                  onHover={setHovered}
                  onToggle={(available) => actions.setAvailable(machine.machine_id, available)}
                  onDelete={() => actions.deleteMachine(machine.machine_id)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {webgl === true && machines.length > 0 && <GalleryPort />}
    </div>
  )
}
