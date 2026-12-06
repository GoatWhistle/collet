"use client"

import { Trash2Icon } from "lucide-react"
import Link from "next/link"
import { ModelImage } from "@/components/renders"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { machineKind } from "@/components/three"
import { Button } from "@/components/ui/button"
import type { CatalogMachine } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Availability } from "./machine-status"
import { MachineTile } from "./machine-tile"

export interface MachineCardProps {
  readonly machine: CatalogMachine
  readonly index: number
  readonly webgl: boolean
  readonly flat: boolean
  readonly hot: boolean
  readonly dim: boolean
  readonly fresh: boolean
  readonly onHover: (id: string | null) => void
  readonly onToggle: (available: boolean) => void
  readonly onDelete: () => void
}

export function MachineCard({
  machine,
  index,
  webgl,
  flat,
  hot,
  dim,
  fresh,
  onHover,
  onToggle,
  onDelete,
}: MachineCardProps) {
  const { t } = useT()
  const id = machine.machine_id
  return (
    <article
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
      className={cn(
        "group relative overflow-hidden rounded-lg panel transition-[border-color,background-color,box-shadow,opacity] duration-300",
        "hover:border-signal/45 hover:shadow-e3 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        fresh && "border-signal ring-2 ring-signal/40",
        dim && "opacity-80",
        !machine.available && "bg-sunken",
      )}
    >
      <div className="relative aspect-[4/3] bg-[radial-gradient(ellipse_at_50%_70%,var(--color-muted),transparent_70%)]">
        {webgl ? (
          <MachineTile
            kind={machineKind(machine)}
            phase={index * 1.7}
            hot={hot || fresh}
            dim={dim}
            running={machine.available}
          />
        ) : (
          flat && (
            <ModelImage
              name={`machine-${machineKind(machine)}`}
              className={cn(
                "px-8 pt-6 pb-2 transition-[opacity,scale] duration-300",
                hot && "scale-[1.03]",
                !machine.available && "opacity-60",
              )}
            />
          )
        )}
      </div>
      <div className="flex items-center justify-between gap-4 px-5 pt-1 pb-3">
        <div className="min-w-0">
          <Link
            href={`/machines/${encodeURIComponent(id)}`}
            className={cn(
              "text-xl font-medium tracking-tight outline-none after:absolute after:inset-0",
              !machine.available && "text-muted-foreground",
            )}
          >
            {id}
          </Link>
          <p className="truncate text-sm text-muted-foreground">{machine.model}</p>
        </div>
        <Availability
          id={id}
          available={machine.available}
          onChange={onToggle}
          className="relative z-10 shrink-0"
        />
      </div>
      <ConfirmDelete name={id} onConfirm={onDelete}>
        <Button
          variant="ghost"
          size="icon-lg"
          className="absolute top-2 right-2 z-10 size-11 text-muted-foreground hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 touch:opacity-100"
          aria-label={t("machines.delete", { id })}
        >
          <Trash2Icon />
        </Button>
      </ConfirmDelete>
    </article>
  )
}
