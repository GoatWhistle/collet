"use client"

import { AnimatePresence, motion, type Variants } from "motion/react"
import { useRef } from "react"
import { AgentSequence } from "@/components/states/agent-sequence"
import { type MessageKey, useT } from "@/lib/i18n"
import { LaunchError } from "./steps/launch-error"
import { MachineStep } from "./steps/machine-step"
import { PartStep } from "./steps/part-step"
import { TaskStep } from "./steps/task-step"
import { STEPS, type Wizard } from "./use-wizard"

const HINTS: Partial<Record<number, MessageKey>> = {
  2: "wizard.machines.hint",
}

const variants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 36 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -24,
    transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
  }),
}

export interface StepBodyProps {
  readonly wizard: Wizard
  readonly stagger: boolean
  readonly building: boolean
  readonly error: unknown
  readonly uploading: boolean
  readonly onUploading: (value: boolean) => void
  readonly onFocusMachine: (id: string | null) => void
}

function Content(props: StepBodyProps) {
  const { wizard, stagger, building, error, onFocusMachine } = props
  if (wizard.step === 0)
    return (
      <PartStep
        partId={wizard.part?.part_id ?? null}
        stagger={stagger}
        uploading={props.uploading}
        onUploading={props.onUploading}
        onChoose={wizard.choosePart}
      />
    )
  if (wizard.step === 1)
    return (
      <TaskStep
        partId={wizard.part?.part_id ?? null}
        hasStored={wizard.part?.has_task === true}
        useStored={wizard.useStored}
        file={wizard.taskFile}
        onStored={wizard.setStored}
        onFile={wizard.setFile}
      />
    )
  if (building) return <AgentSequence />
  return (
    <div className="grid gap-4">
      <MachineStep
        selected={wizard.selected}
        loads={wizard.loads}
        stagger={stagger}
        onChange={wizard.setMachines}
        onLoad={wizard.setLoad}
        onFocus={onFocusMachine}
      />
      <LaunchError error={error} onToTask={() => wizard.go(1)} />
    </div>
  )
}

export function StepBody(props: StepBodyProps) {
  const { t } = useT()
  const { step, direction } = props.wizard
  const heading = useRef<HTMLHeadingElement>(null)
  const id = props.building ? "launch" : (STEPS[step] ?? "part")
  const hint = props.building ? undefined : HINTS[step]

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      custom={direction}
      onExitComplete={() =>
        requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
      }
    >
      <motion.section
        key={id}
        custom={direction}
        variants={variants}
        initial="enter"
        animate="center"
        exit="exit"
        aria-labelledby="wizard-step-title"
        className="grid content-start gap-6"
      >
        <header className="grid gap-2">
          <h1
            id="wizard-step-title"
            ref={heading}
            tabIndex={-1}
            className="text-headline outline-none text-balance"
          >
            {t(id === "launch" ? "wizard.launch.building" : `wizard.${id}.title`)}
          </h1>
          {hint !== undefined && <p className="text-sm text-muted-foreground">{t(hint)}</p>}
        </header>
        <Content {...props} />
      </motion.section>
    </AnimatePresence>
  )
}
