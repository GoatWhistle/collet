"use client"

import { XIcon } from "lucide-react"
import { motion, type PanInfo, useDragControls } from "motion/react"
import { type PointerEvent, type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { EASE_OUT } from "../motion"
import { useWide } from "./use-wide"

export interface SidePanelProps {
  readonly title: ReactNode
  readonly contentKey: string
  readonly actions?: ReactNode
  readonly onClose: () => void
  readonly children: ReactNode
}

const SIDE = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16, transition: { duration: 0.14 } },
}

const BOTTOM = {
  initial: { opacity: 0, y: 48 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: "100%", transition: { duration: 0.18 } },
}

const CLOSE_DISTANCE = 72
const CLOSE_SPEED = 480

export function SidePanel({ title, contentKey, actions, onClose, children }: SidePanelProps) {
  const { t } = useT()
  const wide = useWide()
  const drag = useDragControls()
  const [settled, setSettled] = useState(false)
  const onGrab = (event: PointerEvent<HTMLElement>) => {
    if (!settled) return
    if (event.target instanceof Element && event.target.closest("button") !== null) return
    drag.start(event)
  }
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > CLOSE_DISTANCE || info.velocity.y > CLOSE_SPEED) onClose()
  }
  return (
    <motion.aside
      {...(wide ? SIDE : BOTTOM)}
      transition={{ duration: 0.26, ease: EASE_OUT }}
      drag={wide ? false : "y"}
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.6 }}
      onDragEnd={onDragEnd}
      onAnimationComplete={() => setSettled(true)}
      aria-live="polite"
      className="panel-glass pointer-events-auto flex max-h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl"
    >
      <header
        onPointerDown={wide ? undefined : onGrab}
        className={cn(
          "relative flex items-start gap-2 border-b border-line px-5 py-4",
          !wide && "touch-none px-4 pt-5 pb-3",
        )}
      >
        {!wide && (
          <span
            className="absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-line-loud"
            aria-hidden="true"
          />
        )}
        <motion.div
          key={contentKey}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="grid min-w-0 flex-1 gap-1"
        >
          {title}
        </motion.div>
        <div className="-mr-1.5 flex shrink-0 gap-0.5">
          {actions}
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.pipeline.close")}
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </div>
      </header>
      <motion.div
        key={contentKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
        className={cn(
          "grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain px-5 py-4",
          !wide && "px-4",
        )}
      >
        {children}
      </motion.div>
    </motion.aside>
  )
}
