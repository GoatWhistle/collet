import { MachineDetail } from "@/features/machines"

export default async function Page({ params }: PageProps<"/machines/[id]">) {
  const { id } = await params
  return <MachineDetail id={decodeURIComponent(id)} />
}
