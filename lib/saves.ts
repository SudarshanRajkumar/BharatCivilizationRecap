import { createStore, del, get, getMany, keys, setMany, type UseStore } from 'idb-keyval'
import type { Game } from './simulation'
import { kitProblem, worldProblem, type Kit, type WorldState } from './world/state'
// Browser saves are local to this origin and device.
/** The single slot used before versioned saves. It is read, never written or removed. */
export const legacyKey = 'bharatciv:1'
const prefix = 'bharatciv:2:',
  backup = ':previous'
export type Snapshot = {
  version: 2
  id: string
  savedAt: number
  game: Game
  kit: Kit
  worlds: Record<string, WorldState>
}
export type SaveInfo = {
  id: string
  name: string
  home: string
  year: number
  turn: number
  savedAt?: number
  worlds: number
  legacy?: boolean
  problem?: string
}
const fields = [
  'start',
  'year',
  'seed',
  'rng',
  'turn',
  'population',
  'migration',
  'food',
  'water',
  'health',
  'learning',
  'roads',
  'industry',
  'tech',
  'trade',
  'defence',
  'forest',
  'stability',
  'tax',
  'treasury',
  'trust',
  'influence',
  'farm',
  'ports',
  'rail',
] as const
const town = (t: Game['origin'] | undefined) =>
  !!t &&
  typeof t.name === 'string' &&
  Array.isArray(t.pos) &&
  t.pos.length === 2 &&
  t.pos.every(Number.isFinite)
export function gameProblem(g: Game | undefined): string | undefined {
  if (!g || typeof g !== 'object') return 'no game data'
  if (typeof g.name !== 'string' || !town(g.origin)) return 'home settlement'
  if (!Array.isArray(g.towns) || !g.towns.length || !g.towns.every(town)) return 'settlements'
  if (!Array.isArray(g.log)) return 'turn log'
  const bad = fields.find((k) => !Number.isFinite(g[k]))
  if (bad) return bad
  if (!g.year || g.year < -3000 || g.year > 2100) return 'year'
}
export function problem(s: Snapshot | undefined): string | undefined {
  if (!s || typeof s !== 'object') return 'unreadable data'
  if (s.version !== 2)
    return typeof s.version === 'number' && s.version > 2 ? 'made by a newer version' : 'unknown format'
  if (typeof s.id !== 'string') return 'save identity'
  const game = gameProblem(s.game) || kitProblem(s.kit)
  if (game) return game
  if (!s.worlds || typeof s.worlds !== 'object') return 'local worlds'
  for (const w of Object.values(s.worlds)) {
    const p = worldProblem(w)
    if (p) return p
  }
}
export const newId = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
/** Tests replace this to exercise failed writes. */
export const io = { get, getMany, keys, setMany, del, createStore, store: undefined as UseStore | undefined }
const info = (id: string, s: Snapshot): SaveInfo => ({
  id,
  name: s.game.name,
  home: s.game.origin.name,
  year: s.game.year,
  turn: s.game.turn,
  savedAt: s.savedAt,
  worlds: Object.keys(s.worlds).length,
})
export async function listSaves(): Promise<SaveInfo[]> {
  const ids = ((await io.keys(io.store)) as string[]).filter(
    (k) => typeof k === 'string' && k.startsWith(prefix) && !k.endsWith(backup)
  )
  const rows = await io.getMany<Snapshot>(ids, io.store)
  const list = rows.map((s, i): SaveInfo => {
    const id = ids[i].slice(prefix.length),
      p = problem(s)
    return p
      ? { id, name: 'Damaged save', home: '', year: 1, turn: 0, worlds: 0, problem: p, savedAt: s?.savedAt }
      : info(id, s!)
  })
  list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
  const old = await io.get<Game>(legacyKey, io.store)
  if (old)
    list.push({
      id: legacyKey,
      name: old.name || 'Earlier save',
      home: old.origin?.name || '',
      year: old.year || 1,
      turn: old.turn || 0,
      worlds: 0,
      legacy: true,
      problem: gameProblem(old),
    })
  return list
}
/** Reads a save, falling back to the previous good copy. Nothing is deleted when a copy is damaged. */
export async function readSave(id: string): Promise<{ snapshot?: Snapshot; game: Game; note: string }> {
  if (id === legacyKey) {
    const game = await io.get<Game>(legacyKey, io.store),
      p = gameProblem(game)
    if (p) throw new Error('The earlier save cannot be read: ' + p + '. It has been left untouched.')
    return {
      game: game!,
      note: 'Loaded local save. The original stays as it was. Saving creates a new copy.',
    }
  }
  const [now, before] = await io.getMany<Snapshot>([prefix + id, prefix + id + backup], io.store)
  const p = problem(now)
  if (!p) return { snapshot: now, game: now!.game, note: 'Loaded local save.' }
  if (!problem(before))
    return {
      snapshot: before,
      game: before!.game,
      note: 'The latest save is damaged (' + p + '). Loaded the one before it.',
    }
  throw new Error('This save cannot be read: ' + p + '. It has been left untouched.')
}
/** Writes one complete snapshot and keeps the last good one, in a single transaction. */
export async function writeSave(s: Snapshot) {
  const p = problem(s)
  if (p) throw new Error('Refusing to save damaged data: ' + p)
  const key = prefix + s.id,
    old = await io.get<Snapshot>(key, io.store)
  const rows: [string, Snapshot][] = [[key, s]]
  if (old && !problem(old)) rows.push([key + backup, old])
  await io.setMany(rows, io.store)
}
export async function removeSave(id: string) {
  if (id === legacyKey) return
  await io.del(prefix + id, io.store)
  await io.del(prefix + id + backup, io.store)
}
