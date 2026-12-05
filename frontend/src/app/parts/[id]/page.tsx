import { PartDetail } from "@/features/parts"

export default async function Page({ params }: PageProps<"/parts/[id]">) {
  const { id } = await params
  return <PartDetail id={decodeURIComponent(id)} />
}
