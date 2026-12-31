import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { Generator, chunk, height, at, type Meta } from '../lib/world/generate'
import { Voxels } from '../lib/world/voxels'
import { fallbackTerrain } from '../lib/world/dem'
import { newWorld } from '../lib/world/create'
import { kitProblem, newKit, worldProblem } from '../lib/world/state'
import { Session, still, type Economy, type Plan } from '../lib/world/session'
import { B, blocks, textures } from '../lib/world/blocks'
import { body, move, obstructed, raycast, safe } from '../lib/world/physics'
import { route } from '../lib/world/path'
import { add, count, emptyBag, take } from '../lib/world/bag'
import { buildings, items, recipes, type BuildingKind } from '../lib/world/rules'
import { template } from '../lib/world/structures'
import {
  featured,
  pickProfile,
  resolvePlace,
  shapes,
  support,
  worldSeed,
  type Profile,
} from '../lib/world/places'
import { apply, blocked, start, type Game, type Project } from '../lib/simulation'
import type { Place } from '../lib/atlas'

const places = JSON.parse(readFileSync('public/geo/places.json', 'utf8')) as Place[]
const imphal = places.find((p) => p[0] === 'Imphal')!
const kohima = places.find((p) => p[0] === 'Kohima')!
const make = (seed = 42, place = imphal) => newWorld(place, seed, fallbackTerrain())
function economy(game: Game): Economy & { current: Game; accepted: Project[] } {
  const e = {
    current: game,
    accepted: [] as Project[],
    game: () => e.current,
    build(key: Project) {
      const reason = blocked(e.current, key)
      if (reason) return { ok: false as const, reason }
      const before = e.current
      e.current = apply(before, { type: 'build', key })
      e.accepted.push(key)
      return { ok: true as const, before, after: e.current }
    },
  }
  return e
}
function session(seed = 42, place = imphal) {
  const eco = economy(
    start('River League', { name: place[0], pos: [place[1], place[2]], id: place[4] }, 1650, seed)
  )
  const s = new Session(make(seed, place), newKit(), eco)
  const said: string[] = []
  s.onSay = (t) => said.push(t)
  return { s, eco, said }
}
const give = (s: Session, bill: Record<string, number>) => {
  for (const [k, n] of Object.entries(bill)) s.kit.slots = add(s.kit.slots, k as never, n)!
}
const run = (s: Session, seconds: number, until?: () => boolean) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    s.update(1 / 60, still)
    if (until?.()) return true
  }
  return !until
}
/** The first acceptable position for a plan, scanning the commons. */
function site(s: Session, kind: BuildingKind | 'farm', rot = 0) {
  const g = s.gen
  for (let z = 206; z > 120; z--)
    for (let x = Math.round(g.channel(z)) - 27; x < Math.round(g.channel(z)) + 8; x++) {
      const p = s.plan(kind, { x, y: 20, z }, rot, true)
      if (p?.ok) return p
    }
}
const shelter = (s: Session) => {
  give(s, { shelterKit: 1 })
  const p = site(s, 'shelter')!
  expect(s.confirm(p, true)).toMatchObject({ ok: true })
  return s.state.buildings.at(-1)!
}

describe('terrain', () => {
  it('is identical whatever order chunks are visited in', () => {
    const meta = make().meta
    const list = [
      [7, 11],
      [8, 11],
      [7, 12],
      [0, 0],
      [15, 15],
      [6, 9],
      [-2, 18],
    ]
    const a = new Generator(meta),
      b = new Generator(meta)
    const first = list.map(([x, z]) => a.generate(x, z)),
      second = [...list]
        .reverse()
        .map(([x, z]) => b.generate(x, z))
        .reverse()
    expect(second).toEqual(first)
  })
  it('separates campaigns and places but not repeat visits', () => {
    expect(worldSeed(42, imphal[4])).toBe(worldSeed(42, imphal[4]))
    expect(worldSeed(42, imphal[4])).not.toBe(worldSeed(43, imphal[4]))
    expect(worldSeed(42, imphal[4])).not.toBe(worldSeed(42, kohima[4]))
  })
  it.each(Object.keys(shapes) as Profile[])(
    'gives %s a dry arrival, a walk to water and starter materials',
    (profile) => {
      for (const seed of [1, 42, 9001]) {
        const w = make(seed)
        w.meta.profile = profile
        const g = new Generator(w.meta),
          v = new Voxels(g, {})
        expect(obstructed(v, g.spawn.x, g.spawn.y, g.spawn.z)).toBe(false)
        expect(v.get(Math.floor(g.spawn.x), g.spawn.y, Math.floor(g.spawn.z))).not.toBe(B.water)
        const path = route(v, g.spawn, { x: g.shore.x, y: 20, z: g.shore.z }, 9000, 2)
        expect(path, profile + ' ' + seed).toBeTruthy()
        expect(path!.length).toBeLessThan(60)
        let logs = 0,
          stone = 0
        for (let x = -22; x <= 22; x++)
          for (let z = -22; z <= 22; z++)
            for (let y = 20; y < 34; y++) {
              const b = v.get(Math.floor(g.spawn.x) + x, y, Math.floor(g.spawn.z) + z)
              if (b === B.log || b === B.pine) logs++
              if (
                b === B.stone &&
                v.get(Math.floor(g.spawn.x) + x, y + 1, Math.floor(g.spawn.z) + z) === B.air
              )
                stone++
            }
        expect(logs, profile + ' timber').toBeGreaterThan(8)
        expect(stone, profile + ' stone').toBeGreaterThan(5)
      }
    }
  )
  it('keeps edits, including removed defaults, across chunk unloads', () => {
    const edits = {},
      v = new Voxels(new Generator(make().meta), edits)
    const y = v.ground(100, 100)
    v.set(100, y, 100, B.air)
    v.set(111, y + 1, 100, B.brick)
    v.trim(-50, -50, 1)
    expect(v.loaded).toBe(0)
    expect(v.get(100, y, 100)).toBe(B.air)
    expect(v.get(111, y + 1, 100)).toBe(B.brick)
    const again = new Voxels(new Generator(make().meta), JSON.parse(JSON.stringify(edits)))
    expect(again.get(100, y, 100)).toBe(B.air)
  })
  it('covers every block and texture reference', () => {
    for (const id of Object.values(B)) {
      expect(blocks[id], String(id)).toBeTruthy()
      for (const t of blocks[id].tex) expect(textures).toContain(t)
    }
    expect(at(15, height - 1, 15)).toBe(chunk * chunk * height - 1)
  })
})
describe('movement', () => {
  const world = () => new Voxels(new Generator(make().meta), {})
  const flat = (v: Voxels) => {
    for (let x = 90; x < 112; x++)
      for (let z = 90; z < 112; z++) for (let y = 30; y < 40; y++) v.set(x, y, z, y === 30 ? B.stone : B.air)
  }
  const go = (x = 0, z = 0, jump = false) => ({ x, z, jump, speed: 4.5, autostep: true })
  it('falls, lands, walks, climbs one block and stops at two', () => {
    const v = world()
    flat(v)
    const b = body({ x: 100.5, y: 34, z: 100.5 })
    for (let i = 0; i < 120; i++) move(v, b, go())
    expect(b).toMatchObject({ y: 31, grounded: true })
    for (let i = 0; i < 60; i++) move(v, b, go(1))
    expect(b.x).toBeGreaterThan(103.5)
    v.set(106, 31, 100, B.stone)
    for (let i = 0; i < 60; i++) move(v, b, go(1))
    expect(b.x).toBeGreaterThan(105)
    for (let z = 90; z < 112; z++) for (const y of [31, 32]) v.set(110, y, z, B.stone)
    for (let i = 0; i < 120; i++) move(v, b, go(1))
    expect(b.x).toBeLessThan(109.75)
    expect(obstructed(v, b.x, b.y, b.z)).toBe(false)
  })
  it('jumps about one block and only from the ground', () => {
    const v = world()
    flat(v)
    const b = body({ x: 100.5, y: 31, z: 100.5 })
    for (let i = 0; i < 5; i++) move(v, b, go())
    let top = 0
    for (let i = 0; i < 40; i++) {
      move(v, b, go(0, 0, true))
      top = Math.max(top, b.y)
    }
    expect(top).toBeGreaterThan(32.1)
    expect(top).toBeLessThan(32.8)
  })
  it('floats in deep water and recovers from an obstructed position', () => {
    const v = world(),
      x = Math.floor(v.gen.channel(120)) + 0.5
    const b = body({ x, y: 18, z: 120.5 })
    for (let i = 0; i < 240; i++) move(v, b, go(0, 0, true))
    expect(b.y).toBeGreaterThan(18)
    const free = safe(v, { x: 100.5, y: 10, z: 100.5 })
    expect(obstructed(v, free.x, free.y, free.z)).toBe(false)
  })
  it('selects the face that was hit', () => {
    const v = world()
    flat(v)
    v.set(100, 32, 95, B.brick)
    expect(raycast(v, { x: 100.5, y: 32.5, z: 100.5 }, { x: 0, y: 0, z: -1 }, 6)).toMatchObject({
      x: 100,
      y: 32,
      z: 95,
      nz: 1,
      block: B.brick,
    })
    expect(raycast(v, { x: 100.5, y: 32.5, z: 100.5 }, { x: 0, y: 0, z: -1 }, 3)).toBeUndefined()
  })
})
describe('bag and crafting', () => {
  it('starts empty and rejects a recipe without changing the bag', () => {
    const { s } = session()
    expect(s.kit.slots.every((a) => !a)).toBe(true)
    give(s, { wood: 1 })
    const before = structuredClone(s.kit.slots)
    expect(s.craft('hoe')).toMatchObject({ ok: false })
    expect(s.kit.slots).toEqual(before)
  })
  it('crafts the starter items at the stated cost', () => {
    const { s } = session()
    give(s, { wood: 6, stone: 1 })
    expect(s.craft('hoe').ok && s.craft('shelterKit').ok).toBe(true)
    expect([
      count(s.kit.slots, 'wood'),
      count(s.kit.slots, 'stone'),
      count(s.kit.slots, 'hoe'),
      count(s.kit.slots, 'shelterKit'),
    ]).toEqual([0, 0, 1, 1])
  })
  it('respects stack limits and never loses items', () => {
    let bag = emptyBag()
    bag = add(bag, 'soil', 27 * 64)!
    expect(add(bag, 'soil')).toBeUndefined()
    expect(take(bag, { soil: 27 * 64 + 1 })).toBeUndefined()
    expect(count(take(bag, { soil: 100 })!, 'soil')).toBe(27 * 64 - 100)
  })
  it('never gains blocks from a recipe loop', () => {
    // Placing and breaking returns the same item, so no recipe may turn output back into more input.
    for (const r of recipes) expect(Object.keys(r.needs)).not.toContain(r.makes)
    for (const r of recipes)
      for (const k of [r.makes, ...Object.keys(r.needs)]) expect(items).toHaveProperty(k)
  })
})
describe('blocks in the world', () => {
  const stand = () => {
    const ctx = session(),
      { s } = ctx
    // A chunk seam runs along x = 96. Clear a small stage across it.
    for (let x = 90; x < 104; x++)
      for (let z = 170; z < 182; z++) for (let y = 21; y < 30; y++) s.world.set(x, y, z, B.air)
    for (let x = 90; x < 104; x++) for (let z = 170; z < 182; z++) s.world.set(x, 20, z, B.soil)
    Object.assign(s.body, { x: 96.5, y: 21, z: 178.5, vy: 0 })
    s.update(0.05, still)
    return ctx
  }
  it('awards one drop per block and consumes one item per placement across a seam', () => {
    const { s } = stand()
    for (const x of [95, 96]) expect(s.breakBlock(x, 20, 176)).toMatchObject({ ok: true })
    expect(count(s.kit.slots, 'soil')).toBe(2)
    expect([s.world.get(95, 20, 176), s.world.get(96, 20, 176)]).toEqual([B.air, B.air])
    for (const x of [95, 96])
      expect(s.place({ x, y: 19, z: 176, nx: 0, ny: 1, nz: 0, block: B.soil, dist: 3 })).toMatchObject({
        ok: true,
      })
    expect(count(s.kit.slots, 'soil')).toBe(0)
    expect([s.world.get(95, 20, 176), s.world.get(96, 20, 176)]).toEqual([B.soil, B.soil])
  })
  it('rejects bad placement and distant edits without a cost', () => {
    const { s } = stand()
    give(s, { stone: 2 })
    const hit = (x: number, y: number, z: number) => ({
      x,
      y,
      z,
      nx: 0,
      ny: 1,
      nz: 0,
      block: B.soil,
      dist: 2,
    })
    expect(s.place(hit(96, 20, 178))).toEqual({ ok: false, reason: 'You are standing there' })
    expect(s.place(hit(103, 20, 170))).toEqual({ ok: false, reason: 'Out of reach' })
    s.world.set(97, 21, 176, B.stone)
    expect(s.place(hit(97, 20, 176))).toEqual({ ok: false, reason: 'That space is occupied' })
    expect(s.breakBlock(103, 20, 170)).toMatchObject({ ok: false })
    expect(count(s.kit.slots, 'stone')).toBe(2)
  })
  it('needs time to gather and works faster with the right tool', () => {
    const { s } = stand()
    s.world.set(96, 21, 176, B.log)
    const hit = { x: 96, y: 21, z: 176, nx: 0, ny: 0, nz: 1, block: B.log as number, dist: 2 }
    let t = 0
    while (s.world.get(96, 21, 176) && t < 5) {
      s.gather(hit, 0.05)
      t += 0.05
    }
    expect(t).toBeGreaterThan(1)
    s.world.set(96, 21, 176, B.log)
    give(s, { axe: 1 })
    s.kit.selected = s.kit.slots.findIndex((a) => a?.item === 'axe')
    let fast = 0
    while (s.world.get(96, 21, 176) && fast < 5) {
      s.gather(hit, 0.05)
      fast += 0.05
    }
    expect(fast).toBeLessThan(0.5)
    expect(s.kit.slots[s.kit.selected]).toMatchObject({ item: 'axe', wear: 1 })
  })
})
describe('shelter, residents and the first farm', () => {
  it('raises a shelter only with a kit and leaves the economy alone', () => {
    const { s, eco } = session()
    const bare = s.plan('shelter', { x: s.gen.pavilion.x + 2, y: 20, z: 172 }, 0, true)!
    expect(bare).toMatchObject({ ok: false, reason: 'Needs 1 shelter kit more' })
    expect(s.confirm(bare, true).ok).toBe(false)
    expect(s.state.buildings).toHaveLength(0)
    const before = eco.current,
      b = shelter(s)
    expect(s.done(b)).toBe(true)
    expect(count(s.kit.slots, 'shelterKit')).toBe(0)
    expect(eco.current).toBe(before)
    expect(s.housing).toBe(2)
    give(s, { shelterKit: 1 })
    const again = s.plan('shelter', { x: b.x + 2, y: b.y, z: b.z + 2 }, 0, true)!
    expect(s.confirm(again, true)).toEqual({ ok: false, reason: 'Too close to First shelter' })
    expect(count(s.kit.slots, 'shelterKit')).toBe(1)
  })
  it('returns no more material from a building than went into it', () => {
    const { s } = session(),
      b = shelter(s)
    let wood = 0,
      other = 0
    for (let y = b.y; y < b.y + 8; y++)
      for (let x = b.x - 1; x < b.x + 6; x++)
        for (let z = b.z - 1; z < b.z + 6; z++) {
          const block = s.world.get(x, y, z)
          if (!block || y === b.y) continue
          Object.assign(s.body, { x: x + 0.5, y: y + 1, z: z + 0.5 })
          const n = count(s.kit.slots, 'wood') + count(s.kit.slots, 'bamboo') + count(s.kit.slots, 'thatch')
          if (!s.breakBlock(x, y, z).ok) continue
          const m = count(s.kit.slots, 'wood') + count(s.kit.slots, 'bamboo') + count(s.kit.slots, 'thatch')
          if (m > n) wood++
          else other++
        }
    expect(wood).toBeLessThanOrEqual(4)
    expect(other).toBeGreaterThan(30)
    expect(s.done(b)).toBe(false)
    expect(s.housing).toBe(0)
  })
  it('recruits only when there is somewhere to sleep', () => {
    const { s } = session()
    expect(s.recruit(1)).toMatchObject({ ok: false, reason: 'Nowhere to sleep. Raise a shelter first' })
    shelter(s)
    expect(s.recruit(1)).toMatchObject({ ok: true })
    expect(s.citizens).toHaveLength(1)
    expect(s.recruit(1)).toMatchObject({ ok: false })
  })
  it('charges the first farm exactly once and matches the stated terms', () => {
    const { s, eco } = session()
    const dry = s.plan('farm', { x: s.gen.plot.x + 1, y: 20, z: s.gen.plot.z + 1 }, 0, true)!
    expect(dry).toMatchObject({ ok: false, reason: 'Needs a hoe' })
    give(s, { hoe: 1 })
    const p = s.plan('farm', { x: s.gen.plot.x + 1, y: 20, z: s.gen.plot.z + 1 }, 0, true)!
    expect(p).toMatchObject({ ok: true })
    expect(eco.current).toMatchObject({ treasury: 180, farm: 43, forest: 76 })
    expect(s.confirm(p, true).ok).toBe(true)
    expect(s.confirm(p, true)).toEqual({ ok: false, reason: 'Overlaps Farm 1' })
    expect(eco.current).toMatchObject({ treasury: 155, farm: 55, forest: 71 })
    expect(eco.accepted).toEqual(['farm'])
    expect(s.state.farms).toHaveLength(1)
    const again = new Session(JSON.parse(JSON.stringify(s.state)), JSON.parse(JSON.stringify(s.kit)), eco)
    expect(again.state.farms).toHaveLength(1)
    expect(again.world.get(p.x, p.y, p.z)).toBe(B.tilled)
    expect(eco.current.treasury).toBe(155)
  })
  it('changes nothing when funds, water or level ground are missing', () => {
    const { s, eco } = session()
    give(s, { hoe: 1 })
    const kit = structuredClone(s.kit),
      edits = structuredClone(s.state.edits)
    const spot = { x: s.gen.plot.x + 1, y: 20, z: s.gen.plot.z + 1 }
    eco.current = { ...eco.current, treasury: 24 }
    const poor = s.plan('farm', spot, 0, true)!
    expect(poor.reason).toBe('Insufficient funds')
    expect(s.confirm(poor, true)).toEqual({ ok: false, reason: 'Insufficient funds' })
    eco.current = { ...eco.current, treasury: 180 }
    const far = s.plan('farm', { x: Math.round(s.gen.channel(172)) - 20, y: 20, z: 172 }, 0, true)!
    expect(far.reason).toMatch(/No open water|Needs grass/)
    expect(s.confirm(far, true).ok).toBe(false)
    const wet = s.plan('farm', { x: Math.round(s.gen.channel(172)), y: 20, z: 172 }, 0, true)!
    expect(wet.ok).toBe(false)
    expect(s.kit).toEqual(kit)
    expect(s.state.edits).toEqual(edits)
    expect(eco.accepted).toEqual([])
  })
  it('sends the farmer to work and keeps the harvest out of the annual game', () => {
    const { s, eco } = session()
    shelter(s)
    s.recruit(1)
    give(s, { hoe: 1 })
    const p = s.plan('farm', { x: s.gen.plot.x + 1, y: 20, z: s.gen.plot.z + 1 }, 0, true)!
    s.confirm(p, true)
    expect(s.assign(1, s.state.farms[0].id).ok).toBe(true)
    const annual = eco.current
    expect(run(s, 200, () => s.state.farms[0].cycles > 0)).toBe(true)
    expect(s.state.store.rice).toBe(9)
    expect(eco.current).toBe(annual)
    expect(eco.current.year).toBe(1650)
  }, 20000)
  it('stops and faces the player when approached', () => {
    const { s } = session(),
      p = s.state.people[0]
    run(s, 2)
    expect(s.isMoving(p)).toBe(true)
    s.attention = p.id
    const { x, z } = p
    run(s, 2)
    expect([p.x, p.z]).toEqual([x, z])
    expect(s.isMoving(p)).toBe(false)
    s.attention = undefined
    run(s, 2)
    expect([p.x, p.z]).not.toEqual([x, z])
  })
  it('explains a blocked route and retries when the path opens', () => {
    const { s } = session()
    shelter(s)
    s.recruit(1)
    give(s, { hoe: 1 })
    const p = s.plan('farm', { x: s.gen.plot.x + 1, y: 20, z: s.gen.plot.z + 1 }, 0, true)!
    s.confirm(p, true)
    const farmer = s.state.people[0]
    Object.assign(farmer, { x: 80.5, z: 172.5, y: s.world.ground(80, 172) + 1 })
    const ring: [number, number, number][] = []
    for (let i = -2; i <= 2; i++)
      for (let k = -2; k <= 2; k++)
        if (Math.max(Math.abs(i), Math.abs(k)) === 2)
          for (let y = farmer.y - 2; y < farmer.y + 5; y++) {
            s.world.set(80 + i, y, 172 + k, B.brick)
            ring.push([80 + i, y, 172 + k])
          }
    s.assign(1, s.state.farms[0].id)
    run(s, 2)
    expect(s.isStuck(farmer)).toBe(true)
    expect(farmer.task).toMatch(/^Route blocked/)
    for (const [x, y, z] of ring) if (y >= farmer.y) s.world.set(x, y, z, B.air)
    expect(run(s, 60, () => s.state.farms[0].cells.some((c) => c >= 0))).toBe(true)
  }, 20000)
  it('never walls a resident in', () => {
    const { s, eco } = session()
    eco.current = { ...eco.current, treasury: 900 }
    shelter(s)
    s.recruit(1)
    const p = s.state.people[0]
    give(s, buildings.school.needs as Record<string, number>)
    const plan = site(s, 'school')!
    // Standing exactly where a wall is about to rise.
    Object.assign(p, { x: plan.x + 0.5, y: plan.y + 1, z: plan.z + 0.5 })
    expect(s.confirm(plan, true).ok).toBe(true)
    const b = s.state.buildings.at(-1)!
    while (b.placed < b.total) s.advance(b, 7)
    const door = s.door(s.state.buildings[0])
    expect(obstructed(s.world, p.x, p.y, p.z)).toBe(false)
    expect(route(s.world, p, door, 9000, 2)).toBeTruthy()
    // Boxed in completely by hand-placed blocks: they report it, then get out.
    Object.assign(p, { x: 100.5, z: 186.5, y: s.world.ground(100, 186, 30) + 1 })
    for (let i = -1; i <= 1; i++)
      for (let k = -1; k <= 1; k++)
        for (let y = p.y; y < p.y + 4; y++)
          if (i || k || y > p.y + 1) s.world.set(100 + i, y, 186 + k, B.brick)
    run(s, 3)
    expect(p.task).toMatch(/^Route blocked/)
    expect(run(s, 60, () => !!route(s.world, p, door, 9000, 2))).toBe(true)
  }, 30000)
  it('builds every catalogue entry from its stated materials', () => {
    for (const kind of Object.keys(buildings) as BuildingKind[]) {
      const rule = buildings[kind],
        { s, eco } = session()
      eco.current = {
        ...eco.current,
        treasury: 400,
        year: Math.max(1650, rule.year || 0),
        tech: Math.max(10, rule.tech || 0),
      }
      give(s, rule.needs as Record<string, number>)
      const found = [0, 1].map((r) => site(s, kind, r)).find((p): p is Plan => !!p)
      expect(found, kind).toBeTruthy()
      expect(s.confirm(found!, true), kind).toMatchObject({ ok: true })
      expect(eco.accepted).toEqual(rule.project ? [rule.project] : [])
      expect(
        s.kit.slots.every((a) => !a),
        kind + ' materials'
      ).toBe(true)
      const b = s.state.buildings[0]
      expect(template(kind).pieces.length).toBe(b.total)
      while (b.placed < b.total) s.advance(b, 50)
      expect(s.done(b), kind).toBe(true)
    }
  }, 60000)
  it('brings newcomers when there are beds and grain, and a builder finishes a site', () => {
    const { s } = session()
    shelter(s)
    s.recruit(1)
    expect(run(s, 5, () => s.state.people.length > 1)).toBe(false)
    s.state.store.rice = 30
    s.state.arrival = 0.01
    expect(run(s, 5, () => s.state.people.length > 1)).toBe(true)
    const p = s.state.people[1]
    expect(p.citizen).toBe(false)
    expect(s.recruit(p.id).ok).toBe(true)
    s.employ(p.id, 'builder')
    give(s, buildings.home.needs as Record<string, number>)
    const plan = site(s, 'home')!
    expect(s.confirm(plan, true).ok).toBe(true)
    const b = s.state.buildings.at(-1)!
    expect(s.done(b)).toBe(false)
    expect(run(s, 150, () => s.done(b))).toBe(true)
    expect(s.housing).toBe(5)
  }, 30000)
})
describe('saved worlds', () => {
  it('survives serialization exactly', () => {
    const { s } = session()
    shelter(s)
    s.recruit(1)
    s.world.set(120, 30, 100, B.brick)
    run(s, 3)
    const copy = JSON.parse(JSON.stringify(s.state))
    expect(worldProblem(copy)).toBeUndefined()
    expect(kitProblem(JSON.parse(JSON.stringify(s.kit)))).toBeUndefined()
    const again = new Session(copy, s.kit, s.eco)
    expect(again.world.get(120, 30, 100)).toBe(B.brick)
    expect(again.housing).toBe(2)
    expect(again.recovered).toBe(false)
    expect(again.state.player).toEqual(s.state.player)
  })
  it('refuses damaged data', () => {
    const w = make()
    expect(worldProblem(undefined)).toBeTruthy()
    expect(worldProblem({ ...w, player: { ...w.player, x: NaN } })).toBeTruthy()
    expect(worldProblem({ ...w, meta: { ...w.meta, generator: 99 } })).toBe('made by a newer version')
    expect(kitProblem({ ...newKit(), slots: [] })).toBeTruthy()
  })
})
describe('places', () => {
  it('marks two reconstructions and types every other settlement', () => {
    expect(Object.keys(featured).map(Number).sort()).toEqual([imphal[4], kohima[4]].sort())
    expect(support(imphal[4])).toBe('reconstruction')
    for (const p of places) expect(shapes).toHaveProperty(pickProfile(p[4], p[3], p[0], 300, 200, 0))
  })
  it('resolves legacy towns only when they are unambiguous', () => {
    expect(resolvePlace(places, { name: 'Imphal', pos: [93.9442, 24.80805] })?.[4]).toBe(imphal[4])
    expect(resolvePlace(places, { name: 'Imphal', pos: [80, 20] })).toBeUndefined()
    expect(resolvePlace(places, { name: 'Old name', pos: [0, 0], id: kohima[4] })?.[0]).toBe('Kohima')
    const twin = [...places, ['Imphal', 93.945, 24.808, 'MN', 1, 0, 0] as Place]
    expect(resolvePlace(twin, { name: 'Imphal', pos: [93.9442, 24.80805] })).toBeUndefined()
  })
})
