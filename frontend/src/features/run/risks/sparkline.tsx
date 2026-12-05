"use client"

import { motion } from "motion/react"

export interface SparklineProps {
  readonly values: readonly number[]
  readonly className?: string
}

const WIDTH = 120
const HEIGHT = 36

export function Sparkline({ values, className }: SparklineProps) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((value, index) => {
    const x = values.length === 1 ? WIDTH : (index / (values.length - 1)) * WIDTH
    const y = HEIGHT - 3 - ((value - min) / span) * (HEIGHT - 6)
    return [x, y] as const
  })
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x},${y}`).join(" ")
  const area = `${line} L${WIDTH},${HEIGHT} L0,${HEIGHT} Z`
  const last = points[points.length - 1]
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        d={area}
        className="fill-signal/10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.25 }}
      />
      <motion.path
        d={line}
        fill="none"
        className="stroke-signal-ink"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />
      {last !== undefined && (
        <motion.path
          d={`M${last[0]},${last[1]} l0.01,0`}
          className="stroke-signal-ink"
          strokeWidth={5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.2 }}
        />
      )}
    </svg>
  )
}
