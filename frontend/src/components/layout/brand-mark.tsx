export function BrandMark({ className }: { readonly className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="7.5"
        className="fill-surface-3 stroke-line-loud"
      />
      <path d="M2.5 9.5a7 7 0 0 1 7-7h13a7 7 0 0 1 7 7" className="stroke-foreground/20" />
      <path
        d="M9 22.5V9.5h14v13H13.5v-8.5h5V18"
        className="stroke-foreground"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18.5" cy="18.5" r="2.6" className="fill-signal" />
      <circle cx="18.5" cy="18.5" r="4.6" className="stroke-signal/40" />
    </svg>
  )
}
