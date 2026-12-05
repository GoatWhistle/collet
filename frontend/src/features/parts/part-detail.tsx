"use client"

import { ArrowLeftIcon, RouteIcon, Trash2Icon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { ErrorState } from "@/components/states/error-state"
import { NoWebgl } from "@/components/states/no-webgl"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDeletePart, usePart, usePartGeometry } from "@/lib/api"
import { errorKey, useDocumentTitle, useT } from "@/lib/i18n"
import { ITEM, PartFacts } from "./part-facts"
import { PartStage } from "./part-stage"
import type { Part } from "./part-types"
import { useDelayed } from "./use-webgl"

function BackLink() {
  const { t } = useT()
  return (
    <Button asChild variant="ghost" size="lg" className="h-11 text-muted-foreground">
      <Link href="/parts">
        <ArrowLeftIcon />
        {t("parts.back")}
      </Link>
    </Button>
  )
}

function Panel({ part }: { readonly part: Part }) {
  const { t } = useT()
  const router = useRouter()
  const remove = useDeletePart()
  const onDelete = () =>
    remove.mutate(part.part_id, {
      onSuccess: () => {
        toast.success(t("parts.deleted", { name: part.designation }))
        router.push("/parts")
      },
      onError: (error) => toast.error(t(errorKey(error))),
    })
  return (
    <motion.aside
      initial="hidden"
      animate="shown"
      transition={{ staggerChildren: 0.05 }}
      className="grid content-start gap-9 border-line px-5 py-8 md:px-8 lg:border-l lg:bg-sunken/40 lg:py-10"
    >
      <motion.header variants={ITEM} className="grid gap-1">
        <h1 className="font-mono text-4xl font-medium tracking-tight break-all">
          {part.designation}
        </h1>
        {part.name !== null && <p className="text-lg">{part.name}</p>}
        <p className="text-sm text-muted-foreground">{t(`parts.source.${part.source}`)}</p>
      </motion.header>
      <PartFacts part={part} />
      <motion.div variants={ITEM} className="grid gap-2">
        <Button asChild size="lg" className="h-12 text-base">
          <Link href={`/runs/new?part=${encodeURIComponent(part.part_id)}`}>
            <RouteIcon />
            {t("parts.route")}
          </Link>
        </Button>
        <ConfirmDelete name={part.designation} onConfirm={onDelete}>
          <Button
            variant="ghost"
            size="lg"
            className="h-11 justify-self-start text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon />
            {t("common.actions.delete")}
          </Button>
        </ConfirmDelete>
      </motion.div>
    </motion.aside>
  )
}

function Stage({ id, name }: { readonly id: string; readonly name: string }) {
  const { t } = useT()
  const geometry = usePartGeometry(id)
  if (geometry.isError) return <NoWebgl />
  if (geometry.data === undefined)
    return <div className="absolute inset-[30%] animate-pulse rounded-full bg-muted/40 blur-3xl" />
  return <PartStage geometry={geometry.data} label={t("parts.scene", { name })} />
}

export function PartDetail({ id }: { readonly id: string }) {
  const part = usePart(id)
  useDocumentTitle("parts.title", part.data?.designation)
  const loading = useDelayed(part.isPending)
  if (part.isError)
    return (
      <div className="grid flex-1 place-items-center">
        <div className="grid justify-items-center gap-2">
          <ErrorState error={part.error} onRetry={() => part.refetch()} compact />
          <BackLink />
        </div>
      </div>
    )
  if (part.data === undefined)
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
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="relative h-[52svh] lg:sticky lg:top-14 lg:h-[calc(100svh-3.5rem)]">
        <Stage id={id} name={part.data.designation} />
        <div className="absolute top-3 left-2 md:left-4">
          <BackLink />
        </div>
      </div>
      <Panel part={part.data} />
    </div>
  )
}
