import { bagSize, items, type Bill, type BuildingKind, buildings, type Role } from './rules'
import { emptyBag, type Slots } from './bag'
import type { Edits } from './voxels'
import type { Meta, XYZ } from './generate'
import { generatorVersion, shapes } from './places'
// Plain, renderer-free state. Everything here is written to a save as is.
export type Kit = {
  slots: Slots
  selected: number
  rules: 'relaxed' | 'survival'
  health: number
  stamina: number
  hunger: number
}
export type Farm = XYZ & {
  id: number
  crop: 'rice' | 'millet'
  /** Nine cells. -1 is bare soil, 0 to 3 is growth. */
  cells: number[]
  cycles: number
  yield: number
  year: number
}
export type Building = XYZ & {
  id: number
  kind: BuildingKind
  rot: number
  placed: number
  total: number
  salvage: Bill
  year: number
  project: boolean
}
export type Person = XYZ & {
  id: number
  name: string
  role: Role
  citizen: boolean
  yaw: number
  home?: number
  farm?: number
  task: string
  wait: number
  since: number
  carrying?: number
}
export type CameraMode = 'first' | 'third'
export type WorldState = {
  meta: Meta
  edits: Edits
  player: XYZ & { yaw: number; pitch: number }
  camera: { mode: CameraMode; strategy: boolean; yaw: number; pitch: number; dist: number; target?: XYZ }
  /** Local hours since arrival. Never linked to the civil year. */
  clock: number
  farms: Farm[]
  buildings: Building[]
  people: Person[]
  store: Bill
  nextId: number
  arrival: number
  hungry: number
  gathered: number
  met: boolean
}
export const newKit = (rules: Kit['rules'] = 'relaxed'): Kit => ({
  slots: emptyBag(),
  selected: 0,
  rules,
  health: 100,
  stamina: 100,
  hunger: 100,
})
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const xyz = (v: Partial<XYZ> | undefined) => !!v && num(v.x) && num(v.y) && num(v.z)
/** Structural checks before a stored world is allowed to replace the running one. */
export function worldProblem(w: WorldState | undefined): string | undefined {
  if (!w || typeof w !== 'object') return 'missing world'
  const m = w.meta
  if (!m || !num(m.place) || !num(m.seed) || !shapes[m.profile] || !Array.isArray(m.terrain?.horizon))
    return 'world description'
  if (!num(m.generator) || m.generator > generatorVersion) return 'made by a newer version'
  if (!xyz(w.player) || !num(w.clock) || !num(w.nextId)) return 'player position'
  if (!w.edits || typeof w.edits !== 'object') return 'terrain changes'
  for (const list of [w.farms, w.buildings, w.people])
    if (!Array.isArray(list) || !list.every((a) => xyz(a) && num(a.id))) return 'settlement records'
  if (!w.farms.every((f) => Array.isArray(f.cells) && f.cells.length === 9)) return 'farm records'
  if (!w.buildings.every((b) => buildings[b.kind])) return 'building records'
}
export function kitProblem(k: Kit | undefined): string | undefined {
  if (!k || !Array.isArray(k.slots) || k.slots.length !== bagSize) return 'inventory'
  if (!k.slots.every((s) => !s || (items[s.item] && num(s.n) && s.n > 0))) return 'inventory'
}
