"use client"

import { ArrowUpIcon } from "lucide-react"
import { type FormEvent, type KeyboardEvent, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useT } from "@/lib/i18n"

export interface ComposerProps {
  readonly value: string
  readonly pending: boolean
  readonly onChange: (value: string) => void
  readonly onSend: () => void
}

export function Composer({ value, pending, onChange, onSend }: ComposerProps) {
  const { t } = useT()
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (value !== "") field.current?.focus()
  }, [value])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (value.trim() !== "" && !pending) onSend()
  }
  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
  }
  return (
    <form onSubmit={submit} className="relative">
      <Textarea
        ref={field}
        rows={2}
        value={value}
        aria-label={t("run.chat.placeholder")}
        placeholder={t("run.chat.placeholder")}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKey}
        className="max-h-40 min-h-14 resize-none rounded-2xl pr-14"
      />
      <Button
        type="submit"
        size="icon-lg"
        aria-label={t("run.chat.send")}
        aria-busy={pending}
        disabled={value.trim() === "" || pending}
        className="absolute right-2 bottom-2 rounded-full"
      >
        {pending ? <Spinner /> : <ArrowUpIcon />}
      </Button>
    </form>
  )
}
