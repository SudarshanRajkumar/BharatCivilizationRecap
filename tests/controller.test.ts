import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as c from '../lib/controller'
import { gameProblem, io, legacyKey, listSaves, problem, readSave, type Snapshot } from '../lib/saves'
import { apply, blocked, start, type Game } from '../lib/simulation'
import { useAtlas } from '../lib/store'
import { paths, progress, rank, ranks } from '../lib/civilization'
import { newWorld } from '../lib/world/create'
import { fallbackTerrain } from '../lib/world/dem'
import type { Place } from '../lib/atlas'

const places = JSON.parse(readFileSync('public/geo/places.json', 'utf8')) as Place[]
const imphal = places.find((p) => p[0] === 'Imphal')!
const s = useAtlas.getState
const fresh = (seed = 42) =>
  start('River League', { name: 'Imphal', pos: [imphal[1], imphal[2]], id: imphal[4] }, 1650, seed)
/** A worker that answers only when told to, so late replies can be tested. */
class SlowWorker {
  static made: SlowWorker[] = []
  onmessage?: (e: { data: unknown }) => void
  onerror?: () => void
  dead = false
  sent: { id: number; game: Game; order: { type: 'step' } }[] = []
  constructor() {
    SlowWorker.made.push(this)
  }
  postMessage(d: never) {
    this.sent.push(d)
  }
  answer(i = this.sent.length - 1) {
    const { id, game, order } = this.sent[i]
    this.onmessage?.({ data: { id, game: apply(game, order) } })
  }
  terminate() {
    this.dead = true
  }
}
// An in-memory stand-in for IndexedDB with the same all-or-nothing batch write.
const disk = new Map<string, unknown>()
let refuse = false
beforeEach(() => {
  disk.clear()
  refuse = false
  SlowWorker.made = []
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('Worker', SlowWorker)
  io.get = (async (k: string) => structuredClone(disk.get(k))) as never
  io.getMany = (async (ks: string[]) => ks.map((k) => structuredClone(disk.get(k)))) as never
  io.keys = (async () => [...disk.keys()]) as never
  io.setMany = (async (rows: [string, unknown][]) => {
    if (refuse) throw new Error('QuotaExceededError')
    for (const [k, v] of rows) disk.set(k, structuredClone(v))
  }) as never
  useAtlas.setState({
    places,
    game: undefined,
    campaign: undefined,
    view: 'atlas',
    panel: 'overview',
    dirty: false,
    ask: undefined,
    playing: false,
  })
})
afterEach(() => {
  c.dispose()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('annual clock', () => {
  it('advances one year per request and ignores a second click', async () => {
    c.begin(fresh())
    const one = c.nextYear()
    expect(await c.nextYear()).toBe(false)
    expect(SlowWorker.made[0].sent).toHaveLength(1)
    SlowWorker.made[0].answer()
    expect(await one).toBe(true)
    expect(s().game!.year).toBe(1651)
    expect(s().game).toEqual(apply(fresh(), { type: 'step' }))
    expect(s().lastYearReport).toMatchObject({ before: { year: 1650 }, after: { year: 1651 } })
  })
  it('drops replies that belong to a game which was reset or replaced', async () => {
    c.begin(fresh())
    const old = c.nextYear()
    c.begin(fresh(7))
    expect(await old).toBe(false)
    SlowWorker.made[0].answer(0)
    expect(s().game).toEqual(fresh(7))
    const next = c.nextYear()
    SlowWorker.made[0].answer(0)
    expect(s().game!.year).toBe(1650)
    SlowWorker.made[0].answer(1)
    expect(await next).toBe(true)
    expect(s().game!.year).toBe(1651)
  })
  it('finishes the year without a worker when it fails, stalls or never existed', async () => {
    c.begin(fresh())
    const a = c.nextYear()
    SlowWorker.made[0].onerror!()
    expect(await a).toBe(true)
    expect(s().game!.year).toBe(1651)
    c.dispose()
    vi.useFakeTimers()
    const b = c.nextYear()
    vi.advanceTimersByTime(4100)
    expect(await b).toBe(true)
    expect(s().game!.year).toBe(1652)
    vi.useRealTimers()
    c.dispose()
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('blocked')
        }
      }
    )
    expect(await c.nextYear()).toBe(true)
    expect(s().game!.year).toBe(1653)
  })
  it('skips year zero and stops at 2100', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('blocked')
        }
      }
    )
    c.begin({ ...fresh(), year: -1 })
    await c.nextYear()
    expect(s().game!.year).toBe(1)
    c.begin({ ...fresh(), year: 2099 })
    await c.nextYear()
    expect(s().game!.year).toBe(2100)
    expect(await c.nextYear()).toBe(false)
    expect(s().game!.year).toBe(2100)
  })
  it('refuses projects while a year is turning, with nothing charged', async () => {
    c.begin(fresh())
    const y = c.nextYear()
    expect(c.build('farm')).toMatchObject({ ok: false })
    expect(s().game!.treasury).toBe(180)
    SlowWorker.made[0].answer()
    await y
    expect(c.build('farm')).toMatchObject({ ok: true })
  })
})
describe('entering towns', () => {
  it('never charges for an owned town and refuses places that are not settled', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false }))
    c.begin(fresh())
    const before = s().game
    const kohima = places.find((p) => p[0] === 'Kohima')!
    expect(await c.enterWorld(kohima[4])).toBe(false)
    expect(s().view).toBe('atlas')
    expect(await c.enterWorld(imphal[4])).toBe(true)
    expect(s()).toMatchObject({ view: 'world', worldId: imphal[4], playing: false })
    expect(s().game).toBe(before)
    expect(s().campaign!.worlds[imphal[4]].meta).toMatchObject({
      place: imphal[4],
      seed: 42,
      generator: 1,
      terrain: { source: 'fallback' },
    })
    c.exitWorld()
    expect(s()).toMatchObject({ view: 'atlas', panel: 'simulation' })
    expect(await c.enterWorld(imphal[4])).toBe(true)
    expect(s().game).toBe(before)
    c.exitWorld()
    c.build('town', { name: 'Kohima', pos: [kohima[1], kohima[2]], id: kohima[4] })
    expect(s().game!.treasury).toBe(130)
    expect(await c.enterWorld(kohima[4])).toBe(true)
    expect(s().game!.treasury).toBe(130)
    expect(Object.keys(s().campaign!.worlds)).toHaveLength(2)
  })
  it('waits for a year in flight before changing views', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false }))
    c.begin(fresh())
    c.nextYear()
    const entering = c.enterWorld(imphal[4])
    expect(s().view).toBe('atlas')
    SlowWorker.made[0].answer()
    await entering
    expect(s()).toMatchObject({ view: 'world', game: { year: 1651 } })
  })
})
describe('saves', () => {
  const withWorld = (seed = 42) => {
    c.begin(fresh(seed))
    const w = (s().campaign!.worlds[imphal[4]] = newWorld(imphal, seed, fallbackTerrain()))
    w.edits['6,11'] = { 5000: 25 }
    return w
  }
  it('stores the game and its land together and restores both', async () => {
    withWorld()
    c.build('farm')
    expect(s().dirty).toBe(true)
    expect(await c.save()).toBe(true)
    expect(s().dirty).toBe(false)
    const id = s().campaign!.id,
      game = s().game
    c.begin(fresh(9))
    expect(await c.load(id)).toBe(true)
    expect(s().game).toEqual(game)
    expect(s().campaign).toMatchObject({ id, worlds: { [imphal[4]]: { edits: { '6,11': { 5000: 25 } } } } })
  })
  it('keeps playing after a failed write, and keeps the earlier save', async () => {
    const w = withWorld()
    await c.save()
    w.edits['6,11'][5001] = 3
    useAtlas.setState({ dirty: true })
    refuse = true
    expect(await c.save()).toBe(false)
    expect(s()).toMatchObject({ dirty: true, game: { year: 1650 } })
    expect(s().notice).toMatch(/^Not saved/)
    const { snapshot } = await readSave(s().campaign!.id)
    expect(snapshot!.worlds[imphal[4]].edits).toEqual({ '6,11': { 5000: 25 } })
    refuse = false
    expect(await c.save()).toBe(true)
    expect((await readSave(s().campaign!.id)).snapshot!.worlds[imphal[4]].edits['6,11'][5001]).toBe(3)
  })
  it('falls back to the previous copy when the newest is damaged, and deletes nothing', async () => {
    withWorld()
    await c.save()
    c.build('farm')
    await c.save()
    const id = s().campaign!.id,
      key = 'bharatciv:2:' + id
    disk.set(key, { ...(disk.get(key) as Snapshot), worlds: { x: { meta: null } } })
    const damaged = structuredClone(disk.get(key))
    const r = await readSave(id)
    expect(r.note).toMatch(/damaged/)
    expect(r.game.treasury).toBe(180)
    expect(disk.get(key)).toEqual(damaged)
    disk.set(key + ':previous', 'junk')
    await expect(readSave(id)).rejects.toThrow(/left untouched/)
    expect(await c.load(id)).toBe(false)
    expect(s().game!.treasury).toBe(155)
    expect((await listSaves())[0].problem).toBeTruthy()
  })
  it('reads the original single slot without changing it', async () => {
    const old = { ...fresh(), origin: { name: 'Imphal', pos: [imphal[1], imphal[2]] } } as Game
    old.towns = [old.origin]
    disk.set(legacyKey, structuredClone(old))
    expect(await listSaves()).toMatchObject([{ legacy: true, name: 'River League' }])
    await c.loadOrList()
    expect(s().game).toEqual(old)
    expect(s().campaign!.worlds).toEqual({})
    c.build('farm')
    await c.save()
    expect(disk.get(legacyKey)).toEqual(old)
    expect([...disk.keys()]).toHaveLength(2)
    expect(c.placeOf(old.origin)?.[4]).toBe(imphal[4])
  })
  it('keeps campaigns with the same seed apart, and reset starts clean', async () => {
    withWorld()
    await c.save()
    const first = s().campaign!.id
    c.begin(fresh())
    expect(s().campaign!.id).not.toBe(first)
    expect(s().campaign!.worlds).toEqual({})
    await c.save()
    expect(await listSaves()).toHaveLength(2)
    await c.load(first)
    c.reset()
    expect(s().ask).toBeUndefined()
    expect(s().campaign!.id).not.toBe(first)
    expect(s().campaign!.worlds).toEqual({})
    expect((await readSave(first)).snapshot!.worlds[imphal[4]].edits).toEqual({ '6,11': { 5000: 25 } })
  })
  it('asks before unsaved work is lost', () => {
    withWorld()
    c.build('farm')
    c.reset()
    expect(s().ask?.title).toMatch(/again/)
    expect(s().game!.treasury).toBe(155)
    useAtlas.setState({ ask: undefined })
    c.leaveGame()
    expect(s().game).toBeTruthy()
    expect(s().ask!.options.map((o) => o.label)).toEqual([
      'Save and leave',
      'Keep playing',
      'Leave without saving',
    ])
    s().ask!.options[2].run!()
    expect(s()).toMatchObject({ game: undefined, campaign: undefined, year: 2026, panel: 'overview' })
  })
  it('recognizes damaged and newer data', () => {
    expect(gameProblem({ ...fresh(), water: NaN })).toBe('water')
    expect(gameProblem({ ...fresh(), towns: [] })).toBe('settlements')
    expect(gameProblem(undefined)).toBeTruthy()
    withWorld()
    const good = c.snapshot()!
    expect(problem(good)).toBeUndefined()
    expect(problem({ ...good, version: 3 as 2 })).toBe('made by a newer version')
  })
})
describe('civilization', () => {
  it('leaves games without the newer projects exactly as they were', () => {
    // Values recorded from the first release of the engine.
    let g = start('River League', { name: 'Imphal', pos: [93.94, 24.81] }, 1650, 92)
    for (let i = 0; i < 25; i++) g = apply(g, { type: 'step' })
    expect(Object.keys(g)).toEqual(Object.keys(start('a', g.origin, 1, 1)))
    expect([g.rng, g.population, g.treasury, g.food, g.water, g.stability]).toMatchInlineSnapshot(`
      [
        3491841571,
        16295,
        287,
        62,
        95,
        100,
      ]
    `)
  })
  it('gates agreements, contests and future works', () => {
    const g = fresh()
    expect(blocked(g, 'pact')).toBe('Requires 45 trust')
    expect(blocked(g, 'frontier')).toBe('Requires 45 defence')
    expect(blocked(g, 'routes')).toBe('Settle another town to connect')
    expect(blocked(g, 'energy')).toMatch(/2010/)
    expect(blocked({ ...g, year: 2040, tech: 70 }, 'climate')).toBeUndefined()
    const peace = apply({ ...g, trust: 60 }, { type: 'build', key: 'pact' })
    expect(peace.pact).toBe(true)
    expect(blocked({ ...peace, defence: 80 }, 'frontier')).toBe('Ruled out by your agreements')
    expect(apply(peace, { type: 'build', key: 'influence' }).pact).toBe(false)
  })
  it('settles a frontier contest in three years from the seeded generator', () => {
    const g = apply({ ...fresh(), defence: 90, treasury: 300 }, { type: 'build', key: 'frontier' })
    const run = () => {
      let x = g
      for (let i = 0; i < 3; i++) x = apply(x, { type: 'step' })
      return x
    }
    expect(run()).toEqual(run())
    expect(run().frontier).toBeUndefined()
    expect(run().log.some((l) => /Frontier contest/.test(l))).toBe(true)
    expect(run().influence).not.toBe(g.influence)
  })
  it('reads standing and progress without changing the game', () => {
    const g = fresh(),
      copy = structuredClone(g)
    expect(rank(g)).toMatchObject({ level: 0, name: 'Settlement', next: { name: 'Growing town' } })
    expect(rank({ ...g, population: 13000, farm: 60 }).name).toBe('Growing town')
    for (const p of paths) {
      expect(progress(g, p.goals)).toBeGreaterThanOrEqual(0)
      expect(progress(g, p.goals)).toBeLessThanOrEqual(100)
    }
    expect(ranks).toHaveLength(7)
    expect(g).toEqual(copy)
  })
})
