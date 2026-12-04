import { clsx } from "clsx"
import { type DragEvent, useId, useState } from "react"
import { Icon } from "../../primitives/icon/icon"
import styles from "./file-drop.module.css"

export interface FileDropProps {
  readonly label: string
  readonly hint: string
  readonly accept: string
  readonly file: File | null
  readonly onChange: (file: File | null) => void
  readonly className?: string | undefined
}

export function FileDrop({ label, hint, accept, file, onChange, className }: FileDropProps) {
  const id = useId()
  const [over, setOver] = useState(false)
  const drop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setOver(false)
    onChange(event.dataTransfer.files.item(0))
  }
  return (
    <label
      htmlFor={id}
      className={clsx(styles.drop, className)}
      data-over={over}
      data-filled={file !== null}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className={styles.input}
        onChange={(event) => onChange(event.currentTarget.files?.item(0) ?? null)}
      />
      <Icon name={file === null ? "upload" : "file"} size="md" className={styles.icon} />
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        <span className={styles.hint}>{file === null ? hint : file.name}</span>
      </span>
    </label>
  )
}
