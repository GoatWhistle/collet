export function BrandMark({ className }: { readonly className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <rect x="3" y="3" width="26" height="26" rx="7" className="fill-foreground" />
      <path
        d="M10 22V13l6-4 6 4v9"
        className="stroke-background"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="17" r="2.6" className="fill-signal" />
    </svg>
  )
}
