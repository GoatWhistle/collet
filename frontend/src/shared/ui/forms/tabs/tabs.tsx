import { clsx } from "clsx"
import { type KeyboardEvent, useId } from "react"
import { useInputModality, useSlidingIndicator } from "../../../motion"
import styles from "./tabs.module.css"

export interface TabItem<T extends string> {
  readonly value: T
  readonly label: string
  readonly count?: number | undefined
}

export interface TabsProps<T extends string> {
  readonly label: string
  readonly items: readonly TabItem<T>[]
  readonly value: T
  readonly onChange: (value: T) => void
  readonly idPrefix?: string | undefined
  readonly className?: string | undefined
}

export function tabPanelId(prefix: string, value: string): string {
  return `${prefix}-panel-${value}`
}

export function Tabs<T extends string>({
  label,
  items,
  value,
  onChange,
  idPrefix,
  className,
}: TabsProps<T>) {
  const fallback = useId()
  const prefix = idPrefix ?? fallback
  const modality = useInputModality()
  const { listRef, indicatorRef, itemRef } = useSlidingIndicator<HTMLDivElement>(value, {
    instant: modality.instant,
    radiusToken: "--radius-sm",
  })
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    modality.onKeyDown()
    const index = items.findIndex((item) => item.value === value)
    const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 }
    let next: TabItem<T> | undefined
    if (event.key === "Home") next = items[0]
    else if (event.key === "End") next = items[items.length - 1]
    else if (steps[event.key] !== undefined)
      next = items[(index + (steps[event.key] ?? 0) + items.length) % items.length]
    if (next === undefined) return
    event.preventDefault()
    onChange(next.value)
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${next.value}"]`)?.focus()
  }
  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={clsx(styles.tabs, className)}
      onKeyDown={move}
      onPointerDown={modality.onPointerDown}
    >
      <span ref={indicatorRef} className={styles.indicator} aria-hidden="true" />
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            ref={itemRef(item.value)}
            type="button"
            role="tab"
            id={`${prefix}-tab-${item.value}`}
            data-tab={item.value}
            aria-selected={selected}
            aria-controls={tabPanelId(prefix, item.value)}
            tabIndex={selected ? 0 : -1}
            className={styles.tab}
            data-selected={selected}
            onClick={() => onChange(item.value)}
          >
            <span>{item.label}</span>
            {item.count === undefined ? null : <span className={styles.count}>{item.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
