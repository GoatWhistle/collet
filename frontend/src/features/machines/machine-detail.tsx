"use client"

import { ArrowLeftIcon, Trash2Icon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { ErrorState } from "@/components/states/error-state"
import { machineKind } from "@/components/three"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError, type Catalog, type CatalogMachine, useCatalog, useReadings } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { FACT_ITEM, MachineFacts, OperationChips } from "./machine-facts"
import { MachineLoad } from "./machine-load"
import { MachineStage } from "./machine-stage"
import { Availability } from "./machine-status"
import { ReadingsChart } from "./readings-chart"
import { useMachineActions } from "./use-machine-actions"
import { useDelayed } from "./use-webgl"

function BackLink() {
  const { t } = useT()
  return (
    <Button asChild variant="ghost" size="lg" className="h-11 text-muted-foreground">
      <Link href="/machines">
        <ArrowLeftIcon />
        {t("machines.back")}
      </Link>
    </Button>
  )
}

function Panel({
  machine,
  catalog,
}: {
  readonly machine: CatalogMachine
  readonly catalog: Catalog
}) {
  const { t } = useT()
  const router = useRouter()
  const actions = useMachineActions()
  const readings = useReadings(machine.machine_id)
  const id = machine.machine_id
  return (
    <motion.aside
      initial="hidden"
      animate="shown"
      transition={{ staggerChildren: 0.05 }}
      className="grid content-start gap-9 border-line px-5 py-8 md:px-8 lg:border-l lg:bg-sunken/40 lg:py-10"
    >
      <motion.header variants={FACT_ITEM} className="grid gap-1">
        <h1 className="text-4xl font-medium tracking-tight">{id}</h1>
        <p className="text-lg">{machine.model}</p>
        <p className="text-sm text-muted-foreground">{machine.equipment_type}</p>
      </motion.header>
      <motion.div variants={FACT_ITEM}>
        <Availability
          id={id}
          available={machine.available}
          onChange={(on) => actions.setAvailable(id, on)}
        />
      </motion.div>
      <motion.div variants={FACT_ITEM}>
        <MachineLoad id={id} load={machine.load_pct} />
      </motion.div>
      <MachineFacts machine={machine} />
      <OperationChips ids={machine.operation_ids} operations={catalog.operations} />
      {readings.data !== undefined && <ReadingsChart readings={readings.data.readings} />}
      <motion.div variants={FACT_ITEM}>
        <ConfirmDelete
          name={id}
          onConfirm={() => actions.deleteMachine(id, () => router.push("/machines"))}
        >
          <Button
            variant="ghost"
            size="lg"
            className="-ml-2.5 h-11 text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon />
            {t("common.actions.delete")}
          </Button>
        </ConfirmDelete>
      </motion.div>
    </motion.aside>
  )
}

export function MachineDetail({ id }: { readonly id: string }) {
  const { t } = useT()
  const catalog = useCatalog()
  const machine = catalog.data?.machines.find((item) => item.machine_id === id)
  useDocumentTitle("machines.title", id)
  const loading = useDelayed(catalog.isPending)

  if (catalog.isError)
    return <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} className="flex-1" />
  if (catalog.data === undefined)
    return loading ? (
      <div className="grid flex-1 gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Skeleton className="h-[50svh] lg:h-auto" />
        <div className="grid content-start gap-4">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-24" />
        </div>
      </div>
    ) : null
  if (machine === undefined)
    return (
      <div className="grid flex-1 place-items-center">
        <div className="grid justify-items-center gap-2">
          <ErrorState error={new ApiError(404, "machine_not_found")} compact />
          <BackLink />
        </div>
      </div>
    )
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="relative h-[56svh] lg:sticky lg:top-14 lg:h-[calc(100svh-3.5rem)]">
        <MachineStage
          kind={machineKind(machine)}
          capacity={machine.capacity_mm}
          running={machine.available}
          label={t("machines.scene", { id })}
        />
        <div className="absolute top-3 left-2 md:left-4">
          <BackLink />
        </div>
      </div>
      <Panel machine={machine} catalog={catalog.data} />
    </div>
  )
}
