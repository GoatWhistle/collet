import type { Link } from "./layout"

export type Selection =
  | { readonly kind: "node"; readonly id: string }
  | { readonly kind: "links"; readonly links: readonly Link[] }
  | null
