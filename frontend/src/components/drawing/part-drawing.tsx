"use client"

import { motion } from "motion/react"
import { useMemo, useRef } from "react"
import type { PartProfile } from "@/components/three/part/part-profile"
import type { StageState } from "@/components/three/part/stage-plan"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { HoleDims, OverallDims } from "./drawing-dims"
import { Holes, Levels, Marks } from "./drawing-layers"
import { type DrawingMarks, drawingShape } from "./drawing-shape"
import { fitView, holeOffsets, type Margins, marginsFor } from "./drawing-view"
import { useBoxSize } from "./use-box-size"

const BARE: Margins = { top: 10, right: 10, bottom: 10, left: 10 }
const NONE = { across: [], along: [] }

export interface PartDrawingProps {
  readonly profile: PartProfile
  readonly state: StageState
  readonly label: string
  readonly marks?: DrawingMarks | null
  readonly markKey?: string
  readonly flipped?: boolean
  readonly dims?: boolean
  readonly className?: string
}

export function PartDrawing({
  profile,
  state,
  label,
  marks = null,
  markKey = "",
  flipped = false,
  dims = true,
  className,
}: PartDrawingProps) {
  const { locale } = useT()
  const box = useRef<HTMLDivElement>(null)
  const size = useBoxSize(box)
  const shape = useMemo(
    () => drawingShape(profile, state, marks, flipped),
    [profile, state, marks, flipped],
  )
  const offsets = useMemo(
    () => (dims ? holeOffsets(shape.holes, shape.bounds, flipped) : NONE),
    [dims, shape, flipped],
  )
  const margins = dims ? marginsFor(offsets.across.length, offsets.along.length) : BARE
  const view =
    size === null ? null : fitView(shape.bounds, size.width, size.height, margins, flipped)
  const format = (value: number) => formatNumber(locale, value, 1)
  const dimProps = { view, bounds: shape.bounds, holes: shape.holes, flipped, format, ...offsets }
  return (
    <div
      ref={box}
      className={cn(
        "size-full [--draw-deep:color-mix(in_oklch,var(--ink)_14%,var(--surface-1))] [--draw-top:var(--surface-1)] dark:[--draw-deep:var(--surface-1)] dark:[--draw-top:var(--surface-4)]",
        className,
      )}
    >
      {size !== null && view !== null && (
        <svg
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          role="img"
          aria-label={label}
          className="block font-sans text-[14px] tabular-nums"
        >
          <Levels view={view} shape={shape} />
          <Holes view={view} holes={shape.holes} />
          {shape.marks !== null && (
            <motion.g
              key={markKey}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <Marks view={view} shape={shape} marks={shape.marks} />
            </motion.g>
          )}
          {dims && <OverallDims {...dimProps} view={view} />}
          {dims && <HoleDims {...dimProps} view={view} />}
        </svg>
      )}
    </div>
  )
}
