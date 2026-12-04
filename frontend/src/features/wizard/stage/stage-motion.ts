import { PART_HOME, type Slot, TRAVEL_HOP, TRAVEL_SEGMENT } from "./stage-layout"

export interface Station {
  readonly id: string
  readonly slot: Slot
}

export interface TravelPose {
  x: number
  y: number
  z: number
  active: string | null
}

const FRONT = 1.7

export function approach(current: number, goal: number, rate: number, dt: number): number {
  return current + (goal - current) * (1 - Math.exp(-rate * dt))
}

function smooth(value: number): number {
  return value * value * (3 - 2 * value)
}

function stationX(stations: readonly Station[], index: number): number {
  const station = index === 0 ? undefined : stations[index - 1]
  if (station === undefined) return PART_HOME.wide.position[0]
  return station.slot.x + Math.sin(station.slot.angle) * FRONT
}

function stationZ(stations: readonly Station[], index: number): number {
  const station = index === 0 ? undefined : stations[index - 1]
  if (station === undefined) return PART_HOME.wide.position[2]
  return station.slot.z + Math.cos(station.slot.angle) * FRONT
}

function stationId(stations: readonly Station[], index: number): string | null {
  return index === 0 ? null : (stations[index - 1]?.id ?? null)
}

export function travelPose(stations: readonly Station[], clock: number, out: TravelPose): void {
  const count = stations.length + 1
  const segment = Math.floor(clock / TRAVEL_SEGMENT)
  const local = smooth((clock % TRAVEL_SEGMENT) / TRAVEL_SEGMENT)
  const from = segment % count
  const to = (segment + 1) % count
  out.x = stationX(stations, from) + (stationX(stations, to) - stationX(stations, from)) * local
  out.z = stationZ(stations, from) + (stationZ(stations, to) - stationZ(stations, from)) * local
  out.y = Math.sin(Math.PI * local) * TRAVEL_HOP
  out.active = stationId(stations, local > 0.55 ? to : from)
}
