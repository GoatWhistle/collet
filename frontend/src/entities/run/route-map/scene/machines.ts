import { Group } from "three"
import type { Kit } from "./materials"
import { block, rod } from "./solids"

export type ModelKind = "blank" | "machining" | "transport" | "control" | "part" | "blocked"

export interface Model {
  readonly group: Group
  readonly seat: readonly [number, number, number]
}

const QUARTER_TURN = Math.PI / 2

function mill(kit: Kit): Model {
  const group = new Group()
  const bed = 0.6
  const column = 2.7
  group.add(
    block(kit, [3.4, bed, 2.6], [0, bed / 2, 0]),
    block(kit, [2.7, 0.16, 1.7], [0, bed + 0.08, 0.3]),
    block(kit, [1.4, column, 0.6], [0, bed + column / 2, -1]),
    block(kit, [1.2, 0.7, 1.2], [0, bed + column - 0.45, -0.1]),
    rod(kit, 0.17, 0.4, [0, bed + column - 1, 0.2]),
    rod(kit, 0.05, 0.36, [0, bed + column - 1.38, 0.2]),
  )
  return { group, seat: [0, bed + 0.16, 0.3] }
}

function controlDesk(kit: Kit): Model {
  const group = new Group()
  const top = 0.92
  group.add(
    block(kit, [2.6, 0.58, 1.8], [0, 0.29, 0]),
    block(kit, [3.2, 0.34, 2.4], [0, 0.75, 0]),
    block(kit, [0.2, 1.5, 0.2], [-1.4, top + 0.75, -0.6]),
    block(kit, [0.2, 1.5, 0.2], [1.4, top + 0.75, -0.6]),
    block(kit, [3, 0.24, 0.3], [0, top + 1.62, -0.6]),
    block(kit, [0.18, 0.8, 0.18], [0.5, top + 1.22, -0.36]),
    rod(kit, 0.03, 0.34, [0.5, top + 0.65, -0.36]),
  )
  return { group, seat: [0, top, 0.25] }
}

function cart(kit: Kit): Model {
  const group = new Group()
  const deck = 0.66
  group.add(
    block(kit, [2.8, 0.12, 2], [0, deck, 0]),
    block(kit, [2.8, 0.22, 0.06], [0, deck + 0.17, 0.97]),
    block(kit, [2.8, 0.22, 0.06], [0, deck + 0.17, -0.97]),
    block(kit, [0.06, 0.22, 2], [1.37, deck + 0.17, 0]),
    block(kit, [0.06, 0.22, 2], [-1.37, deck + 0.17, 0]),
    block(kit, [0.06, 0.9, 0.06], [-1.37, deck + 0.73, 0.7]),
    block(kit, [0.06, 0.9, 0.06], [-1.37, deck + 0.73, -0.7]),
    block(kit, [0.06, 0.06, 1.46], [-1.37, deck + 1.18, 0]),
  )
  for (const x of [-1.1, 1.1])
    for (const z of [-0.75, 0.75]) {
      const wheel = rod(kit, 0.2, 0.12, [x, 0.2, z])
      wheel.rotation.x = QUARTER_TURN
      group.add(block(kit, [0.1, 0.34, 0.1], [x, 0.43, z]), wheel)
    }
  return { group, seat: [0, deck + 0.06, 0] }
}

function pedestal(kit: Kit): Model {
  const group = new Group()
  group.add(block(kit, [2.9, 0.36, 2.2], [0, 0.18, 0]))
  return { group, seat: [0, 0.36, 0] }
}

const BUILDERS: Readonly<Record<ModelKind, (kit: Kit) => Model>> = {
  blank: pedestal,
  machining: mill,
  transport: cart,
  control: controlDesk,
  part: pedestal,
  blocked: pedestal,
}

export function machineModel(kit: Kit, kind: ModelKind): Model {
  return BUILDERS[kind](kit)
}
