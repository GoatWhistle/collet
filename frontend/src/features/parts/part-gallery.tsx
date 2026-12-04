"use client"

import { BoxesIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ErrorState } from "@/components/states/error-state"
import { useDeletePart, useParts } from "@/lib/api"
import { errorKey, useDocumentTitle, useT } from "@/lib/i18n"
import { GalleryPort } from "./gallery-port"
import { GallerySkeleton } from "./gallery-skeleton"
import { PartCard } from "./part-card"
import { UploadDialog } from "./upload-dialog"
import { useFresh, useStagger } from "./use-fresh"
import { useWebgl } from "./use-webgl"

const EASE = [0.22, 1, 0.36, 1] as const

export function PartGallery() {
  const { t } = useT()
  useDocumentTitle("parts.title")
  const parts = useParts()
  const remove = useDeletePart()
  const webgl = useWebgl()
  const [hovered, setHovered] = useState<string | null>(null)
  const list = useMemo(() => parts.data?.parts ?? [], [parts.data])
  const ids = useMemo(() => list.map((part) => part.part_id), [list])
  const [fresh, setFresh] = useFresh("part", ids)
  const delay = useStagger(ids, parts.isSuccess)

  const onDelete = (id: string, name: string) =>
    remove.mutate(id, {
      onSuccess: () => toast.success(t("parts.deleted", { name })),
      onError: (error) => toast.error(t(errorKey(error))),
    })

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 pt-10 pb-16 md:px-8 md:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{t("parts.title")}</h1>
          <p className="text-muted-foreground">
            {parts.data === undefined ? t("parts.lead") : t("parts.count", { count: list.length })}
          </p>
        </div>
        <UploadDialog onCreated={setFresh} />
      </header>
      {parts.isPending && <GallerySkeleton />}
      {parts.isError && <ErrorState error={parts.error} onRetry={() => parts.refetch()} />}
      {parts.isSuccess && list.length === 0 && (
        <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed p-10 text-center">
          <div className="grid justify-items-center gap-3">
            <BoxesIcon className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">{t("parts.empty.title")}</p>
            <p className="max-w-xs text-sm text-muted-foreground">{t("parts.empty.body")}</p>
          </div>
        </div>
      )}
      {list.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((part, index) => (
              <motion.li
                key={part.part_id}
                id={`part-${part.part_id}`}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
                transition={{
                  duration: 0.28,
                  ease: EASE,
                  delay: delay(part.part_id, index),
                  layout: { duration: 0.28, ease: EASE },
                }}
              >
                <PartCard
                  part={part}
                  webgl={webgl === true}
                  hot={hovered === part.part_id || fresh === part.part_id}
                  dim={hovered !== null && hovered !== part.part_id}
                  fresh={fresh === part.part_id}
                  delay={delay(part.part_id, index) * 2}
                  onHover={setHovered}
                  onDelete={() => onDelete(part.part_id, part.designation)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {webgl === true && list.length > 0 && <GalleryPort />}
    </div>
  )
}
