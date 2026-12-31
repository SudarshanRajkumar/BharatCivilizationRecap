import { useAtlas, type Campaign } from './store'
import { cityEntry, defaults, fmt, type Place } from './atlas'
import { apply, blocked, start, type Game, type Order, type Project, type Town } from './simulation'
import { listSaves, newId, readSave, writeSave, type Snapshot } from './saves'
import { newKit, type Kit } from './world/state'
import { resolvePlace } from './world/places'
// The only owner of the annual clock, the worker, orders and saves. It outlives every panel, so the
// strategy panel, the overhead view and the walkable world always act on the same game.
const state = useAtlas.getState
const patch = (p: Partial<ReturnType<typeof state>>) => useAtlas.setState(p)

let worker: Worker | null = null,
  workerFailed = false,
  ticket = 0
let flight:
  | {
      id: number
      game: Game
      order: Order
      done: Promise<boolean>
      finish: (ok: boolean) => void
      timer: number
    }
  | undefined
export const busy = () => !!flight

function startWorker() {
  if (worker || workerFailed) return
  try {
    worker = new Worker(new URL('./engine.worker.ts', import.meta.url))
    worker.onmessage = ({ data }: { data: { id: number; game: Game } }) => {
      if (flight?.id === data.id) land(data.game)
    }
    worker.onerror = stopWorker
  } catch {
    worker = null
    workerFailed = true
  }
}
/** A failed worker never loses a year: the same order runs here instead. */
function stopWorker() {
  worker?.terminate()
  worker = null
  workerFailed = true
  if (flight) land(apply(flight.game, flight.order))
}
function land(game: Game) {
  const f = flight
  if (!f) return
  flight = undefined
  clearTimeout(f.timer)
  const s = state()
  if (game !== f.game && game.year !== f.game.year) patch({ lastYearReport: { before: f.game, after: game } })
  patch({ game, dirty: true, playing: game.year < 2100 && s.playing })
  f.finish(true)
}
/** Drops any reply that belongs to a game which is no longer current. */
function cancel() {
  ticket++
  if (!flight) return
  clearTimeout(flight.timer)
  const f = flight
  flight = undefined
  f.finish(false)
}
/** Waits for an annual step that has already been sent. */
export const settled = () => flight?.done ?? Promise.resolve(true)
/** Advances exactly one civil year. A second request while one is running is ignored. */
export function nextYear(): Promise<boolean> {
  const { game } = state()
  if (!game || flight || game.year >= 2100) return Promise.resolve(false)
  patch({ notice: '' })
  const order: Order = { type: 'step' }
  let finish = (_: boolean) => {}
  const done = new Promise<boolean>((r) => (finish = r))
  flight = { id: ++ticket, game, order, done, finish, timer: 0 }
  startWorker()
  if (worker) {
    flight.timer = window.setTimeout(stopWorker, 4000)
    worker.postMessage({ id: flight.id, game, order })
  } else land(apply(game, order))
  return done
}
export type Accepted = { ok: true; before: Game; after: Game } | { ok: false; reason: string }
/** Applies a project or reports the reason it was refused. The game is untouched on refusal. */
export function build(key: Project, town?: Town): Accepted {
  const before = state().game
  if (!before) return { ok: false, reason: 'No active game' }
  if (flight) return { ok: false, reason: 'The year is still turning. Try again in a moment' }
  const reason = blocked(before, key, town)
  if (reason) return { ok: false, reason }
  const after = apply(before, { type: 'build', key, town })
  if (after === before) return { ok: false, reason: 'The project was not accepted' }
  patch({ game: after, notice: '', dirty: true })
  return { ok: true, before, after }
}
export function setTax(value: number) {
  const { game } = state()
  if (game && !flight) patch({ game: apply(game, { type: 'tax', value }), dirty: true })
}
const fresh = (rules: Kit['rules']): Campaign => ({ id: newId(), kit: newKit(rules), worlds: {} })
/** Makes a game current. Every new campaign gets its own identity, so equal seeds never share edits. */
export function begin(game: Game, campaign?: Campaign, rules: Kit['rules'] = 'relaxed') {
  cancel()
  patch({
    game,
    campaign: campaign || fresh(rules),
    view: 'atlas',
    worldId: undefined,
    pending: undefined,
    selected: undefined,
    playing: false,
    compare: undefined,
    dirty: false,
    lastYearReport: undefined,
    focus: { pos: game.origin.pos, zoom: 5 },
    layers: { ...defaults, borders: game.start < 1947 ? 0 : 100 },
    notice: '',
  })
}
export function reset() {
  const { game: g, campaign, dirty } = state()
  if (!g) return
  const run = () => begin(start(g.name, g.origin, g.start, g.seed), undefined, campaign?.kit.rules)
  if (!dirty || !campaign || !Object.keys(campaign.worlds).length) return run()
  patch({
    ask: {
      title: 'Start this game again?',
      body: 'Unsaved changes, including anything built in the 3D world, will be lost. Earlier saves are kept.',
      options: [{ label: 'Keep playing' }, { label: 'Start again', danger: true, run }],
    },
  })
}
export function snapshot(): Snapshot | undefined {
  const { game, campaign } = state()
  if (!game || !campaign) return
  // One synchronous copy, so the economy and the land in a save always belong together.
  return structuredClone({
    version: 2 as const,
    id: campaign.id,
    savedAt: Date.now(),
    game,
    kit: campaign.kit,
    worlds: campaign.worlds,
  })
}
let saving: Promise<boolean> | undefined
/** Resolves true only after the browser has committed the write. */
export function save(): Promise<boolean> {
  return (saving ??= write().finally(() => (saving = undefined)))
}
async function write() {
  patch({ playing: false })
  await settled()
  const s = snapshot()
  if (!s) return false
  patch({ dirty: false })
  try {
    await writeSave(s)
    const { campaign } = state()
    if (campaign?.id === s.id) campaign.savedAt = s.savedAt
    patch({ notice: 'Saved locally · ' + fmt(s.game.year) })
    return true
  } catch (e) {
    console.warn(e)
    patch({
      dirty: true,
      notice:
        'Not saved. Browser storage refused the write. Your game is still running, so you can try again.',
    })
    return false
  }
}
export async function load(id: string) {
  try {
    const { snapshot: s, game, note } = await readSave(id)
    begin(game, s && { id: s.id, kit: s.kit, worlds: s.worlds, savedAt: s.savedAt })
    patch({ panel: 'simulation', notice: note })
    return true
  } catch (e) {
    patch({
      notice: e instanceof Error && /save/.test(e.message) ? e.message : 'Browser storage is unavailable.',
    })
    return false
  }
}
/** Loads the only save directly. With several, returns them so the player can choose. */
export async function loadOrList() {
  try {
    const list = (await listSaves()).filter((s) => !s.problem)
    if (list.length === 1) {
      await load(list[0].id)
      return []
    }
    if (!list.length) patch({ notice: 'No game has been saved on this device.' })
    return list
  } catch {
    patch({ notice: 'Browser storage is unavailable.' })
    return []
  }
}
/** Closes the game and returns to the sourced atlas. Unsaved work needs an explicit choice. */
export function leaveGame(then?: () => void) {
  const close = () => {
    cancel()
    patch({
      game: undefined,
      campaign: undefined,
      view: 'atlas',
      worldId: undefined,
      lastYearReport: undefined,
      dirty: false,
      notice: '',
      year: 2026,
      layers: defaults,
      panel: 'overview',
      playing: false,
      selected: undefined,
      pending: undefined,
      focus: { home: true },
    })
    then?.()
  }
  patch({ playing: false })
  if (!state().dirty) return close()
  patch({
    ask: {
      title: 'Leave Alternate History?',
      body: 'This game has changes that are not saved.',
      options: [
        { label: 'Save and leave', run: async () => (await save()) && close() },
        { label: 'Keep playing' },
        { label: 'Leave without saving', danger: true, run: close },
      ],
    },
  })
}
/** The settlement record behind a town, when it can be identified without guessing. */
export const placeOf = (t: Town | undefined): Place | undefined =>
  t ? resolvePlace(state().places, t) : undefined
export const ownedTown = (id: number) => state().game?.towns.find((t) => placeOf(t)?.[4] === id)
/** Opens the walkable view of an owned town. It never founds, charges or advances anything. */
export async function enterWorld(id: number): Promise<boolean> {
  const { game, campaign, view, entering } = state()
  if (!game || !campaign || view === 'world' || entering) return false
  const town = ownedTown(id),
    place = placeOf(town)
  if (!place) {
    patch({ notice: 'Only a settled town can be entered.' })
    return false
  }
  patch({ playing: false, entering: place[0], notice: '' })
  await settled()
  if (!campaign.worlds[id]) {
    try {
      const [{ newWorld }, { readTerrain }] = await Promise.all([
        import('./world/create'),
        import('./world/dem'),
      ])
      const terrain = await readTerrain([place[1], place[2]])
      if (state().campaign !== campaign) {
        patch({ entering: undefined })
        return false
      }
      campaign.worlds[id] = newWorld(place, game.seed, terrain)
    } catch {
      patch({
        entering: undefined,
        notice: 'The 3D world could not be loaded. Your game is unchanged. Try again in a moment.',
      })
      return false
    }
  }
  patch({ entering: undefined, view: 'world', worldId: id, playing: false })
  return true
}
export function exitWorld() {
  const { worldId, places } = state(),
    place = places.find((p) => p[4] === worldId)
  patch({ view: 'atlas', panel: 'simulation', playing: false, selected: place && cityEntry(place) })
}
/** For tests and hot reloads. */
export function dispose() {
  cancel()
  worker?.terminate()
  worker = null
  workerFailed = false
}
