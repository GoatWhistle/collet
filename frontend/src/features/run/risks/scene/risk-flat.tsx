"use client"

import { motion } from "motion/react"
import { ModelImage } from "@/components/renders"
import { cn } from "@/lib/utils"
import type { RiskMachine } from "../machines"

export interface RiskFlatProps {
  readonly machines: readonly RiskMachine[]
  readonly focus: string | null
  readonly inset: number
  readonly label: string
}

export function RiskFlat({ machines, focus, inset, label }: RiskFlatProps) {
  const machine = machines.find((item) => item.id === focus) ?? machines[0]
  if (machine === undefined) return null
  return (
    <div
      className="absolute inset-0 p-10 transition-[padding] duration-(--duration-base) ease-out-quint"
      style={{ paddingRight: inset + 40 }}
    >
      <motion.div
        key={machine.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative size-full"
      >
        <ModelImage
          name={`machine-${machine.kind}`}
          label={label}
          priority
          className={cn(!machine.available && "opacity-50 grayscale")}
        />
      </motion.div>
    </div>
  )
}
