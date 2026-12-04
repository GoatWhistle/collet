import type { useParts } from "@/lib/api"

export type Part = NonNullable<ReturnType<typeof useParts>["data"]>["parts"][number]
