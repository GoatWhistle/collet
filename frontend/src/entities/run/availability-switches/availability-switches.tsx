import { useTranslation } from "@/shared/i18n"
import { Switch } from "@/shared/ui"
import type { Availability } from "../run.types"
import styles from "./availability-switches.module.css"

export interface SwitchMachine {
  readonly id: string
  readonly hint: string
}

export interface AvailabilitySwitchesProps {
  readonly machines: readonly SwitchMachine[]
  readonly value: Availability
  readonly onChange: (value: Availability) => void
}

export function AvailabilitySwitches({ machines, value, onChange }: AvailabilitySwitchesProps) {
  const { t } = useTranslation()
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{t("run:availability.legend")}</legend>
      {machines.map((machine) => (
        <Switch
          key={machine.id}
          checked={value[machine.id] ?? true}
          onChange={(checked) => onChange({ ...value, [machine.id]: checked })}
          label={t((value[machine.id] ?? true) ? "run:availability.on" : "run:availability.off", {
            machine: machine.id,
          })}
          hint={machine.hint}
        />
      ))}
    </fieldset>
  )
}
