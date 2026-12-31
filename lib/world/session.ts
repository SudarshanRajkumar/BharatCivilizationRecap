import { apply, blocked, type Game, type Project } from '../simulation'
import { changes } from '../civilization'
import { B, blocks, isCrop, isReplaceable, isWater } from './blocks'
import { add, addAll, count, take, usable, wear } from './bag'
import { Generator, margin, span, waterTop, type XYZ } from './generate'
import { Voxels } from './voxels'
import { body, eye, move, obstructed, overlaps, safe, step, type Body, type Hit } from './physics'
import { footing, route, standable } from './path'
import { rotated, template } from './structures'
import { shapes, people as names } from './places'
import {
  barter,
  barterBonus,
  buildings,
  dayLength,
  durability,
  farmRules,
  growth,
  hotbarSize,
  itemBlock,
  itemName,
  locked,
  maxResidents,
  reach,
  recipes,
  season,
  startHour,
  storeBase,
  toolSpeed,
  type Bill,
  type BuildingKind,
  type Item,
  type Role,
} from './rules'
import type { Building, Farm, Kit, Person, WorldState } from './state'

export type Tone = 'good' | 'bad' | 'info'
export type Result = { ok: true; note: string } | { ok: false; reason: string }
export type Economy = {
  game(): Game | undefined
  /** Applies one project to the annual game, or explains why it cannot. */
  build(key: Project): { ok: true; before: Game; after: Game } | { ok: false; reason: string }
}
export type Input = { ahead: number; side: number; jump: boolean; sprint: boolean }
export const still: Input = { ahead: 0, side: 0, jump: false, sprint: false }
export type PlanKind = BuildingKind | 'farm'
export type Plan = {
  kind: PlanKind
  rot: number
  /** The cell being aimed at. */
  ax: number
  ay: number
  az: number
  /** Minimum corner and ground level. */
  x: number
  y: number
  z: number
  w: number
  d: number
  cells: (XYZ & { ok: boolean })[]
  ok: boolean
  reason?: string
}
export type Target =
  | { type: 'person'; id: number; label: string }
  | { type: 'site'; id: number; label: string }
  | { type: 'store'; id: number; label: string }
  | { type: 'market'; id: number; label: string }
  | { type: 'farm'; id: number; label: string }
type Placed = XYZ & { b: number }
type Goal = XYZ & { key: string; label: string; act?: 'farm' | 'build' | 'gather' | 'deliver'; cell?: number }
const pack = (x: number, y: number, z: number) => (x * 256 + z) * 64 + y
const no = (reason: string): Result => ({ ok: false, reason })
const yes = (note: string): Result => ({ ok: true, note })
const walkSpeed = 4.5,
  sprintSpeed = 7.2,
  residentSpeed = 2.4
export const billText = (b: Bill) =>
  (Object.entries(b) as [Item, number][]).map(([k, n]) => n + ' ' + itemName(k).toLowerCase()).join(', ')

/**
 * Everything that happens in one settlement, with no renderer and no browser API. The annual economy is
 * reached only through `Economy`, so walking, farming and local time can never advance the civil year.
 */
export class Session {
  readonly gen: Generator
  readonly world: Voxels
  readonly body: Body
  readonly crop: 'rice' | 'millet'
  private acc = 0
  private seconds = 0
  private owner = new Map<number, number>()
  private pieces = new Map<number, Placed[]>()
  private paths = new Map<number, { key: string; nodes: XYZ[] }>()
  private stuck = new Map<number, { until: number; rev: number; key: string }>()
  private routed = false
  private gathering?: { key: number; t: number }
  private planned?: { key: string; plan: Plan }
  /** Position one step ago, so the camera can move smoothly between fixed steps. */
  readonly last: XYZ
  /** True when a stored position had to be moved to free ground. */
  recovered = false
  /** The person the player has walked up to. They stop and turn until the player looks away. */
  attention?: number
  onSay?: (text: string, tone: Tone) => void
  onDirty?: () => void
  constructor(
    readonly state: WorldState,
    readonly kit: Kit,
    readonly eco: Economy
  ) {
    this.gen = new Generator(state.meta)
    this.world = new Voxels(this.gen, state.edits)
    this.crop = shapes[state.meta.profile].crop
    for (const b of state.buildings) this.index(b)
    const start = safe(this.world, state.player)
    this.recovered = start !== state.player
    this.body = body(start)
    this.last = { x: start.x, y: start.y, z: start.z }
    this.sync()
  }
  /** Fraction of the next fixed step that has already passed. */
  get alpha() {
    return this.acc / step
  }
  private say(text: string, tone: Tone = 'info') {
    this.onSay?.(text, tone)
  }
  private dirty() {
    this.onDirty?.()
  }
  private sync() {
    const { x, y, z } = this.body
    Object.assign(this.state.player, { x, y, z })
  }
  // ---------------------------------------------------------------- time
  get hour() {
    return (startHour + this.state.clock) % 24
  }
  get day() {
    return Math.floor((startHour + this.state.clock) / 24) + 1
  }
  get season() {
    return season(this.eco.game())
  }
  update(dt: number, input: Input) {
    this.acc = Math.min(this.acc + dt, step * 6)
    while (this.acc >= step) {
      this.acc -= step
      this.tick(input)
    }
  }
  private tick(input: Input) {
    Object.assign(this.last, { x: this.body.x, y: this.body.y, z: this.body.z })
    this.seconds += step
    this.routed = false
    this.walk(input)
    const before = this.day
    this.state.clock += (step * 24) / dayLength
    if (this.day !== before) this.newDay()
    this.grow(step)
    for (const p of this.state.people) this.live(p, step)
    this.arrivals()
  }
  private walk(input: Input) {
    const { state, kit, body: b } = this,
      yaw = state.player.yaw,
      n = Math.hypot(input.ahead, input.side) || 1,
      scale = Math.min(1, n) / n
    const survival = kit.rules === 'survival',
      moving = !!(input.ahead || input.side)
    const sprint = input.sprint && moving && (!survival || (kit.stamina > 1 && kit.hunger > 5))
    const landed = move(this.world, b, {
      x: (-Math.sin(yaw) * input.ahead + Math.cos(yaw) * input.side) * scale,
      z: (-Math.cos(yaw) * input.ahead - Math.sin(yaw) * input.side) * scale,
      jump: input.jump,
      speed: sprint ? sprintSpeed : walkSpeed,
      autostep: true,
    })
    if (survival) {
      kit.hunger = Math.max(0, kit.hunger - step * (sprint ? 0.2 : 0.09))
      kit.stamina = Math.max(0, Math.min(100, kit.stamina + step * (sprint ? -11 : 14)))
      if (landed > 4.5) this.hurt((landed - 4) * 7, 'A hard landing.')
      if (kit.hunger <= 0) this.hurt(step * 0.8)
      else if (kit.hunger > 40 && kit.health < 100) kit.health = Math.min(100, kit.health + step * 0.7)
    }
    this.sync()
  }
  private hurt(amount: number, note?: string) {
    const { kit } = this
    kit.health = Math.max(0, kit.health - amount)
    if (note) this.say(note, 'bad')
    if (kit.health > 0) return
    // Setbacks cost time, never belongings or buildings.
    const home = safe(this.world, this.gen.spawn)
    Object.assign(this.body, body(home))
    kit.health = 60
    kit.hunger = Math.max(kit.hunger, 45)
    this.say('You wake on the arrival path, tired but safe. Nothing was lost.', 'bad')
  }
  /** A way out of any hole: back to the arrival path with everything still in the bag. */
  recall(): Result {
    Object.assign(this.body, body(safe(this.world, this.gen.spawn)))
    this.sync()
    this.dirty()
    return yes('Back on the arrival path.')
  }
  private newDay() {
    const s = this.state,
      n = this.citizens.length
    if (!n) return
    const have = (s.store.rice || 0) + (s.store.millet || 0)
    let need = Math.min(n, have)
    for (const k of ['rice', 'millet'] as const) {
      const k2 = Math.min(need, s.store[k] || 0)
      s.store[k] = (s.store[k] || 0) - k2
      need -= k2
    }
    s.hungry = have >= n ? 0 : s.hungry + 1
    if (s.hungry === 1 && s.farms.length)
      this.say('The village store ran short of grain today. Work slows until it refills.', 'bad')
    this.dirty()
  }
  /** Sleeps until morning. Only the local clock moves. */
  rest(): Result {
    const home = this.state.buildings.find(
      (b) => buildings[b.kind].housing && this.done(b) && this.near(b, 5)
    )
    if (!home) return no('Rest beside a finished shelter or home')
    const hours = (6.5 - this.hour + 24) % 24 || 24,
      day = this.day
    this.state.clock += hours
    if (this.day !== day) this.newDay()
    this.grow((hours * dayLength) / 24)
    Object.assign(this.kit, { health: 100, stamina: 100, hunger: Math.max(20, this.kit.hunger - 18) })
    this.dirty()
    return yes('Morning. The civil year has not changed.')
  }
  // ---------------------------------------------------------------- gathering and placing
  get look(): XYZ {
    const { yaw, pitch } = this.state.player,
      c = Math.cos(pitch)
    return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }
  }
  get eye(): XYZ {
    return { x: this.body.x, y: this.body.y + eye, z: this.body.z }
  }
  private within(x: number, y: number, z: number) {
    const e = this.eye
    const d = Math.hypot(
      Math.max(x - e.x, 0, e.x - x - 1),
      Math.max(y - e.y, 0, e.y - y - 1),
      Math.max(z - e.z, 0, e.z - z - 1)
    )
    return d <= reach + 0.05
  }
  held(): Item | undefined {
    return this.kit.slots[this.kit.selected]?.item
  }
  labour(block: number) {
    const i = blocks[block],
      item = this.held()
    return i.hard / (i.tool && item === i.tool ? toolSpeed : 1)
  }
  /** Holds the gather action on a block. Returns progress from 0 to 1. */
  gather(hit: Hit | undefined, dt: number): number {
    if (!hit || blocks[hit.block].hard === Infinity) {
      this.gathering = undefined
      return 0
    }
    const key = pack(hit.x, hit.y, hit.z)
    if (this.gathering?.key !== key) this.gathering = { key, t: 0 }
    const g = this.gathering
    if (g.t < 0) return 0
    g.t += dt
    const need = this.labour(hit.block)
    if (g.t < need) return g.t / need
    const r = this.breakBlock(hit.x, hit.y, hit.z)
    // A refused block must not report the same reason every frame while the button is held.
    this.gathering = r.ok ? undefined : { key, t: -1 }
    if (!r.ok) this.say(r.reason, 'bad')
    return 0
  }
  release() {
    this.gathering = undefined
  }
  breakBlock(x: number, y: number, z: number): Result {
    const w = this.world,
      block = w.get(x, y, z),
      info = blocks[block]
    if (!block || info.hard === Infinity) return no('Nothing to gather here')
    if (!this.within(x, y, z)) return no('Out of reach')
    if (x < margin || z < margin || x >= span - margin || z >= span - margin || y < 3)
      return no('This ground marks the edge of the valley')
    const farm = this.farmAt(x, z)
    if (farm && (y === farm.y || y === farm.y + 1)) {
      const i = (z - farm.z) * 3 + (x - farm.x)
      if (y === farm.y) return no('This soil belongs to ' + this.farmName(farm))
      if (farm.cells[i] < 3) return no('This crop is not ripe yet')
      const slots = add(this.kit.slots, farm.crop)
      if (!slots) return no('Your bag is full')
      this.kit.slots = slots
      this.harvest(farm, i)
      return yes('+1 ' + itemName(farm.crop))
    }
    let drop = info.drop
    const id = this.owner.get(pack(x, y, z)),
      b = id && this.state.buildings.find((a) => a.id === id)
    if (
      b &&
      drop &&
      this.pieces.get(b.id)!.some((p) => p.x === x && p.y === y && p.z === z && p.b === block)
    ) {
      // A building returns the materials that went into it, then only scraps.
      if (b.salvage[drop]) b.salvage[drop]!--
      else drop = 'offcut'
    }
    let slots = this.kit.slots
    if (drop) {
      const next = add(slots, drop)
      if (!next) return no('Your bag is full')
      slots = next
    }
    const tool = this.held()
    this.kit.slots = tool && durability[tool] && info.tool === tool ? wear(slots, tool, 1) : slots
    const wet =
      y <= waterTop &&
      [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
        [0, 1, 0],
      ].some(([i, j, k]) => isWater(w.get(x + i, y + j, z + k)))
    w.set(x, y, z, wet ? B.water : B.air)
    const above = w.get(x, y + 1, z)
    if (above && !blocks[above].solid && !isWater(above) && !isCrop(above)) w.set(x, y + 1, z, B.air)
    if (block === B.log || block === B.pine || block === B.bamboo) this.wither(x, y, z)
    this.state.gathered++
    this.dirty()
    return yes(drop ? '+1 ' + itemName(drop) : info.name + ' cleared')
  }
  /** Clears leaves that no longer have a trunk nearby. They are not awarded as drops. */
  private wither(x: number, y: number, z: number) {
    const w = this.world,
      leafy = [B.leaves, B.bambooLeaf, B.needles, B.frond, B.acacia] as number[],
      trunk = [B.log, B.pine, B.bamboo] as number[]
    const logs: XYZ[] = [],
      leaves: XYZ[] = []
    for (let i = -7; i <= 7; i++)
      for (let k = -7; k <= 7; k++)
        for (let j = -7; j <= 9; j++) {
          const b = w.get(x + i, y + j, z + k)
          if (trunk.includes(b)) logs.push({ x: x + i, y: y + j, z: z + k })
          else if (leafy.includes(b) && Math.max(Math.abs(i), Math.abs(k)) <= 4)
            leaves.push({ x: x + i, y: y + j, z: z + k })
        }
    for (const l of leaves)
      if (
        !this.owner.has(pack(l.x, l.y, l.z)) &&
        !logs.some((t) => Math.abs(t.x - l.x) + Math.abs(t.z - l.z) <= 4 && Math.abs(t.y - l.y) <= 4)
      )
        w.set(l.x, l.y, l.z, B.air)
  }
  /** Where a block would go, or why it cannot. */
  aim(hit: Hit | undefined): { cell?: XYZ; reason?: string } {
    const item = this.held()
    if (!hit || !item || !itemBlock(item)) return {}
    const soft = isReplaceable(hit.block)
    const cell = soft
      ? { x: hit.x, y: hit.y, z: hit.z }
      : { x: hit.x + hit.nx, y: hit.y + hit.ny, z: hit.z + hit.nz }
    const { x, y, z } = cell
    if (!this.within(x, y, z)) return { cell, reason: 'Out of reach' }
    if (x < margin || z < margin || x >= span - margin || z >= span - margin || y > 62)
      return { cell, reason: 'Beyond the building area' }
    if (!isReplaceable(this.world.get(x, y, z))) return { cell, reason: 'That space is occupied' }
    const f = this.farmAt(x, z)
    if (f && y > f.y && y < f.y + 3) return { cell, reason: 'Keep ' + this.farmName(f) + ' clear' }
    if (overlaps(this.body, x, y, z)) return { cell, reason: 'You are standing there' }
    const p = this.state.people.find((a) => overlaps(a, x, y, z))
    if (p) return { cell, reason: p.name + ' is standing there' }
    return { cell }
  }
  place(hit: Hit | undefined): Result {
    const item = this.held()
    if (!item) return no('Select something to place')
    if (item === 'rice' || item === 'millet' || item === 'meal') return this.eat(item)
    if (item === 'shelterKit') return no('Open blueprints with B to raise the shelter')
    if (!itemBlock(item)) return no(itemName(item) + ' cannot be placed')
    if (!hit) return no('Out of reach')
    const { cell, reason } = this.aim(hit)
    if (!cell || reason) return no(reason || 'Out of reach')
    const { slots, selected } = this.kit,
      s = slots[selected]!
    const next = [...slots]
    next[selected] = s.n > 1 ? { ...s, n: s.n - 1 } : null
    if (!this.world.set(cell.x, cell.y, cell.z, itemBlock(item))) return no('That space is occupied')
    this.kit.slots = next
    this.dirty()
    return yes(itemName(item) + ' placed')
  }
  eat(item: Item): Result {
    const { kit } = this,
      gain = item === 'meal' ? 45 : 9
    if (kit.rules !== 'survival') return no('Eating is only needed under survival rules')
    if (kit.hunger > 98) return no('You are not hungry')
    const slots = take(kit.slots, { [item]: 1 })
    if (!slots) return no('You have none left')
    kit.slots = slots
    kit.hunger = Math.min(100, kit.hunger + gain)
    this.dirty()
    return yes('You eat. Hunger +' + gain)
  }
  // ---------------------------------------------------------------- bag and crafting
  select(i: number) {
    this.kit.selected = ((i % hotbarSize) + hotbarSize) % hotbarSize
  }
  swap(a: number, b: number) {
    const s = [...this.kit.slots]
    ;[s[a], s[b]] = [s[b], s[a]]
    this.kit.slots = s
    this.dirty()
  }
  missing(needs: Bill, times = 1) {
    return (Object.entries(needs) as [Item, number][])
      .map(([k, n]) => [k, n * times - count(this.kit.slots, k)] as const)
      .filter(([, n]) => n > 0)
  }
  craft(id: string): Result {
    const r = recipes.find((a) => a.id === id)
    if (!r) return no('Unknown recipe')
    const short = this.missing(r.needs)
    if (short.length) return no('Needs ' + billText(Object.fromEntries(short)) + ' more')
    const slots = add(take(this.kit.slots, r.needs)!, r.makes, r.count)
    if (!slots) return no('Your bag is full')
    this.kit.slots = slots
    this.dirty()
    return yes('Crafted ' + (r.count > 1 ? r.count + ' ' : '') + itemName(r.makes).toLowerCase())
  }
  // ---------------------------------------------------------------- village store
  get capacity() {
    return (
      storeBase +
      this.state.buildings.reduce((n, b) => n + (this.done(b) ? buildings[b.kind].store || 0 : 0), 0)
    )
  }
  get stored() {
    return Object.values(this.state.store).reduce((a, b) => a + (b || 0), 0)
  }
  private stock(item: Item, n: number) {
    const k = Math.max(0, Math.min(n, this.capacity - this.stored))
    if (k) this.state.store[item] = (this.state.store[item] || 0) + k
    return k
  }
  deposit(item: Item, n = count(this.kit.slots, item)): Result {
    if (durability[item]) return no('Tools stay with you')
    const k = Math.min(n, count(this.kit.slots, item), this.capacity - this.stored)
    if (k <= 0)
      return no(this.stored >= this.capacity ? 'The village store is full' : 'You have none to store')
    this.kit.slots = take(this.kit.slots, { [item]: k })!
    this.stock(item, k)
    this.dirty()
    return yes('Stored ' + k + ' ' + itemName(item).toLowerCase())
  }
  withdraw(item: Item, n: number): Result {
    const k = Math.min(n, this.state.store[item] || 0)
    if (!k) return no('The store has none')
    const slots = add(this.kit.slots, item, k)
    if (!slots) return no('Your bag is full')
    this.kit.slots = slots
    this.state.store[item]! -= k
    this.dirty()
    return yes('Took ' + k + ' ' + itemName(item).toLowerCase())
  }
  offers() {
    const bonus = barterBonus(this.eco.game()?.trade ?? 0)
    return barter.map((o) => ({
      give: o.give,
      get: Object.fromEntries(Object.entries(o.get).map(([k, n]) => [k, Math.floor(n * bonus)])) as Bill,
    }))
  }
  trade(i: number): Result {
    const o = this.offers()[i]
    if (!o) return no('That offer has gone')
    const m = this.state.buildings.find((b) => b.kind === 'market' && this.done(b))
    if (!m) return no('Needs a finished market stall')
    if (!this.citizens.some((p) => p.role === 'merchant')) return no('Ask a resident to work as a merchant')
    const left = take(this.kit.slots, o.give)
    if (!left) return no('Needs ' + billText(o.give))
    const slots = addAll(left, o.get)
    if (!slots) return no('Your bag is full')
    this.kit.slots = slots
    this.dirty()
    return yes('Traded for ' + billText(o.get) + '. The treasury is unchanged.')
  }
  // ---------------------------------------------------------------- plans
  farmName = (f: Farm) => 'Farm ' + (this.state.farms.indexOf(f) + 1)
  farmAt(x: number, z: number) {
    return this.state.farms.find((f) => x >= f.x && x < f.x + 3 && z >= f.z && z < f.z + 3)
  }
  private rect(b: Building) {
    const [w, d] = buildings[b.kind].size
    return b.rot % 2 ? { w: d, d: w } : { w, d }
  }
  /** What confirming would do to the real annual game. */
  preview(key: Project) {
    const g = this.eco.game()
    if (!g) return { reason: 'No active game', rows: [] }
    const reason = blocked(g, key)
    return { reason, rows: reason ? [] : changes(g, apply(g, { type: 'build', key })) }
  }
  plan(kind: PlanKind, at: XYZ | undefined, rot: number, far = false): Plan | undefined {
    if (!at) return
    const g = this.eco.game()
    const near = far ? 0 : Math.round(this.body.x) * 512 + Math.round(this.body.z)
    const key = [
      kind,
      at.x,
      at.y,
      at.z,
      rot,
      this.world.revision,
      near,
      far,
      g?.treasury,
      g?.year,
      this.kit.slots.length && this.bagKey(),
    ].join()
    if (this.planned?.key !== key)
      this.planned = {
        key,
        plan: kind === 'farm' ? this.planFarm(at, far) : this.planBuilding(kind, at, rot, far),
      }
    return this.planned.plan
  }
  private bagKey() {
    return this.kit.slots.map((s) => (s ? s.item + s.n + (s.wear || '') : '')).join('|')
  }
  private overlap(x: number, z: number, w: number, d: number, gap = 0) {
    const f = this.state.farms.find(
      (a) => x < a.x + 3 + gap && x + w + gap > a.x && z < a.z + 3 + gap && z + d + gap > a.z
    )
    if (f) return this.farmName(f)
    const b = this.state.buildings.find((a) => {
      const r = this.rect(a)
      return x < a.x + r.w + gap && x + w + gap > a.x && z < a.z + r.d + gap && z + d + gap > a.z
    })
    return b && buildings[b.kind].name
  }
  private surface(x: number, z: number, y: number) {
    return this.world.ground(x, z, Math.min(62, y + 3))
  }
  private tooFar(x: number, z: number) {
    return Math.hypot(x - this.body.x, z - this.body.z) > 16
  }
  private walkers(): XYZ[] {
    return [this.body, ...this.citizens]
  }
  private reachable(to: XYZ) {
    return this.walkers()
      .slice(0, 3)
      .some((p) => route(this.world, p, to, 9000, 1))
  }
  private planFarm(at: XYZ, far: boolean): Plan {
    const x = at.x - 1,
      z = at.z - 1,
      w = this.world
    const tops = [0, 1, 2].flatMap((j) =>
      [0, 1, 2].map((i) => ({ x: x + i, z: z + j, y: this.surface(x + i, z + j, at.y) }))
    )
    const y = tops[4].y
    const open = [B.grass, B.soil, B.drygrass, B.tilled, B.laterite] as number[]
    let reason: string | undefined
    const cells = tops.map((c) => {
      const top = w.get(c.x, c.y, c.z),
        above = w.get(c.x, c.y + 1, c.z)
      const why =
        c.y !== y
          ? 'Needs level ground'
          : isWater(above) || above === B.paddy || above === B.rice
            ? 'Standing water here'
            : !open.includes(top)
              ? 'Needs grass or open soil'
              : !isReplaceable(above) || w.solid(c.x, c.y + 2, c.z)
                ? 'Something stands in the way'
                : undefined
      reason ??= why
      return { ...c, ok: !why }
    })
    const hit = this.overlap(x, z, 3, 3)
    if (hit) reason = 'Overlaps ' + hit
    if (x < margin || z < margin || x + 3 > span - margin || z + 3 > span - margin)
      reason = 'Too close to the edge of the valley'
    const n = farmRules.water
    let water = false
    for (let i = -n; i < 3 + n && !water; i++)
      for (let k = -n; k < 3 + n && !water; k++)
        for (let j = 0; j < 3 && !water; j++) water = isWater(w.get(x + i, y - j, z + k))
    if (!water) reason ??= 'No open water within ' + n + ' steps'
    if (!far && this.tooFar(x + 1.5, z + 1.5)) reason ??= 'Walk closer to this plot'
    if (!usable(this.kit.slots, 'hoe', farmRules.wear))
      reason ??= count(this.kit.slots, 'hoe') ? 'This hoe is too worn. Craft another' : 'Needs a hoe'
    const g = this.eco.game()
    reason ??= g ? blocked(g, 'farm') : 'No active game'
    if (!reason && !this.reachable({ x: x + 1, y: y + 1, z: z + 1 })) reason = 'No dry route to this plot'
    return {
      kind: 'farm',
      rot: 0,
      ax: at.x,
      ay: at.y,
      az: at.z,
      x,
      y,
      z,
      w: 3,
      d: 3,
      cells,
      ok: !reason,
      reason,
    }
  }
  private planBuilding(kind: BuildingKind, at: XYZ, rot: number, far: boolean): Plan {
    const rule = buildings[kind],
      t = template(kind, this.state.meta.profile),
      [w, d] = rot % 2 ? [t.d, t.w] : [t.w, t.d]
    const x = at.x - (w >> 1),
      z = at.z - (d >> 1),
      v = this.world
    let reason: string | undefined
    const tops: (XYZ & { ok: boolean; wet: boolean })[] = []
    for (let j = 0; j < d; j++)
      for (let i = 0; i < w; i++) {
        const y = this.surface(x + i, z + j, at.y),
          wet = isWater(v.get(x + i, y + 1, z + j))
        tops.push({ x: x + i, z: z + j, y, wet, ok: true })
      }
    const dry = tops.filter((c) => !c.wet)
    const y = dry.length ? Math.max(...dry.map((c) => c.y)) : at.y
    if (kind === 'bridge') {
      const along = (c: XYZ) => (rot % 2 ? c.x - x : c.z - z),
        long = Math.max(w, d)
      for (const c of tops) c.ok = c.wet || c.y === y || (along(c) > 1 && along(c) < long - 2 && c.y < y)
      const ends = tops.filter((c) => along(c) < 1 || along(c) >= long - 1)
      if (ends.some((c) => c.wet || c.y !== y) || tops.filter((c) => c.wet).length < 9)
        reason = 'Span the water with both ends on level banks'
      else if (tops.some((c) => !c.ok)) reason = 'The deck would cut into higher ground'
    } else {
      for (const c of tops) c.ok = !c.wet && y - c.y <= 2
      if (tops.some((c) => c.wet)) reason = 'Needs dry ground'
      else if (tops.some((c) => !c.ok)) reason = 'Needs more level ground'
    }
    if (!reason) {
      const leafy = [B.leaves, B.bambooLeaf, B.needles, B.frond, B.acacia] as number[]
      for (const p of t.pieces) {
        const [i, k] = rotated(p.x, p.z, t.w, t.d, rot)
        const b = v.get(x + i, y + p.y, z + k)
        if (p.y > 0 && !isReplaceable(b) && !leafy.includes(b) && i >= 0 && k >= 0 && i < w && k < d) {
          reason = 'Something stands in the way'
          const c = tops[k * w + i]
          if (c) c.ok = false
        } else if (p.y > 0 && !isReplaceable(b) && !leafy.includes(b)) reason ??= 'Leave room for the roof'
        else if (
          kind === 'shelter' &&
          blocks[p.b].solid &&
          p.y > 0 &&
          this.walkers()
            .concat(this.state.people)
            .some((a) => overlaps(a, x + i, y + p.y, z + k))
        )
          reason ??= 'Step out of the outline first'
      }
    }
    const hit = this.overlap(x, z, w, d, kind === 'road' || kind === 'bridge' ? 0 : 1)
    if (hit) reason = 'Too close to ' + hit
    if (x < margin || z < margin || x + w > span - margin || z + d > span - margin)
      reason = 'Too close to the edge of the valley'
    if (!far && this.tooFar(x + w / 2, z + d / 2)) reason ??= 'Walk closer to this site'
    const g = this.eco.game()
    if (g) reason ??= locked(kind, g)
    const short = this.missing(rule.needs)
    if (short.length) reason ??= 'Needs ' + billText(Object.fromEntries(short)) + ' more'
    if (rule.project) reason ??= g ? blocked(g, rule.project) : 'No active game'
    if (!reason && kind !== 'bridge') {
      const [i, k] = rotated(t.door.x, t.door.z, t.w, t.d, rot)
      const fy = footing(v, x + i, z + k, y + 1)
      if (fy === undefined || !this.reachable({ x: x + i, y: fy, z: z + k }))
        reason = 'No dry route to the doorway'
    }
    return { kind, rot, ax: at.x, ay: at.y, az: at.z, x, y, z, w, d, cells: tops, ok: !reason, reason }
  }
  /**
   * Commits a plan. Every check runs again, then the annual project, the items and the land change in one
   * synchronous step. A refusal at any point leaves all three untouched.
   */
  confirm(p: Plan, far = false): Result {
    this.planned = undefined
    const now = this.plan(p.kind, { x: p.ax, y: p.ay, z: p.az }, p.rot, far)!
    if (!now.ok) return no(now.reason!)
    return now.kind === 'farm' ? this.till(now) : this.raise(now, now.kind)
  }
  private till(p: Plan): Result {
    const r = this.eco.build('farm')
    if (!r.ok) return r
    this.kit.slots = wear(this.kit.slots, 'hoe', farmRules.wear)
    const f: Farm = {
      id: this.state.nextId++,
      x: p.x,
      y: p.y,
      z: p.z,
      crop: this.crop,
      cells: Array(9).fill(-1),
      cycles: 0,
      yield: 0,
      year: r.after.year,
    }
    this.state.farms.push(f)
    for (let i = 0; i < 9; i++) {
      this.world.set(p.x + (i % 3), p.y + 1, p.z + Math.floor(i / 3), B.air)
      this.world.set(p.x + (i % 3), p.y, p.z + Math.floor(i / 3), B.tilled)
    }
    this.planned = undefined
    this.dirty()
    return yes(
      this.farmName(f) +
        ' tilled. Treasury ' +
        r.before.treasury +
        ' → ' +
        r.after.treasury +
        ', farming ' +
        r.before.farm +
        ' → ' +
        r.after.farm +
        '.'
    )
  }
  private raise(p: Plan, kind: BuildingKind): Result {
    const rule = buildings[kind]
    let note = rule.name + (kind === 'shelter' ? ' raised.' : ' marked out.')
    if (rule.project) {
      const r = this.eco.build(rule.project)
      if (!r.ok) return r
      note += ' Treasury ' + r.before.treasury + ' → ' + r.after.treasury + '.'
    } else note += ' A physical structure. The national economy is unchanged.'
    this.kit.slots = take(this.kit.slots, rule.needs)!
    if (kind !== 'bridge')
      for (const c of p.cells) for (let y = c.y + 1; y <= p.y; y++) this.world.set(c.x, y, c.z, B.soil)
    const b: Building = {
      id: this.state.nextId++,
      kind,
      x: p.x,
      y: p.y,
      z: p.z,
      rot: p.rot,
      placed: 0,
      total: 0,
      salvage: kind === 'shelter' ? { wood: 4 } : { ...rule.needs },
      year: this.eco.game()?.year ?? 0,
      project: !!rule.project,
    }
    b.total = this.index(b).length
    // Open the volume so grass and leaves do not grow through walls.
    for (const c of p.cells)
      for (let y = p.y + 1; y < p.y + 7; y++)
        if (!isWater(this.world.get(c.x, y, c.z)) && this.world.get(c.x, y, c.z))
          this.world.set(c.x, y, c.z, B.air)
    this.state.buildings.push(b)
    if (kind === 'shelter') this.advance(b, b.total)
    this.planned = undefined
    this.dirty()
    return yes(note)
  }
  private index(b: Building) {
    const t = template(b.kind, this.state.meta.profile)
    const list = t.pieces.map((p) => {
      const [x, z] = rotated(p.x, p.z, t.w, t.d, b.rot)
      return { x: b.x + x, y: b.y + p.y, z: b.z + z, b: p.b }
    })
    this.pieces.set(b.id, list)
    for (const p of list) this.owner.set(pack(p.x, p.y, p.z), b.id)
    return list
  }
  /** Puts up the next blocks of a site. Returns true when it is finished. */
  advance(b: Building, n: number) {
    const list = this.pieces.get(b.id)!
    while (n-- > 0 && b.placed < list.length) {
      const p = list[b.placed++],
        old = this.world.get(p.x, p.y, p.z)
      if (
        p.y > b.y &&
        blocks[old].solid &&
        ![B.leaves, B.bambooLeaf, B.needles, B.frond, B.acacia].includes(old as 9)
      )
        continue
      this.world.set(p.x, p.y, p.z, p.b)
    }
    const free = safe(this.world, this.body)
    if (free !== (this.body as XYZ)) {
      Object.assign(this.body, { x: free.x, y: free.y, z: free.z, vy: 0 })
      this.sync()
    }
    for (const p of this.state.people) if (obstructed(this.world, p.x, p.y, p.z)) this.relocate(p)
    this.dirty()
    return b.placed >= list.length
  }
  /** Moves someone caught by new walls to the nearest open ground they can walk away from. */
  private relocate(p: Person) {
    const w = this.world,
      hub = this.hub(p),
      x0 = Math.floor(p.x),
      z0 = Math.floor(p.z)
    let to = hub,
      tries = 0
    search: for (let r = 1; r < 9; r++)
      for (let i = -r; i <= r; i++)
        for (let k = -r; k <= r; k++) {
          if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue
          const y = footing(w, x0 + i, z0 + k, Math.floor(p.y))
          if (y === undefined || Math.abs(y - p.y) > 2) continue
          const spot = { x: x0 + i, y, z: z0 + k }
          if (route(w, { x: spot.x + 0.5, y, z: spot.z + 0.5 }, hub, 4000, 2)) {
            to = spot
            break search
          }
          if (++tries > 10) break search
        }
    Object.assign(p, { x: to.x + 0.5, y: to.y, z: to.z + 0.5 })
    this.clearRoute(p)
  }
  help(id: number): Result {
    const b = this.state.buildings.find((a) => a.id === id)
    if (!b || b.placed >= b.total) return no('This building is finished')
    if (!this.near(b, 5)) return no('Walk closer to the site')
    const name = buildings[b.kind].name
    if (this.advance(b, 6)) this.finished(b)
    return yes(
      b.placed >= b.total ? name + ' finished' : name + ' ' + Math.floor((b.placed / b.total) * 100) + '%'
    )
  }
  private finished(b: Building) {
    const r = buildings[b.kind]
    this.say(
      r.name +
        ' finished.' +
        (r.housing ? ' Room for ' + r.housing + ' more.' : r.work ? ' It needs a ' + r.work + '.' : ''),
      'good'
    )
  }
  /** Share of a building's blocks still standing. */
  integrity(b: Building) {
    const list = this.pieces.get(b.id)!
    let n = 0
    for (let i = 0; i < b.placed; i++) if (this.world.get(list[i].x, list[i].y, list[i].z) === list[i].b) n++
    return b.placed ? n / b.placed : 0
  }
  done(b: Building) {
    return b.placed >= b.total && this.whole(b)
  }
  private checks = new Map<number, { rev: number; ok: boolean }>()
  private whole(b: Building) {
    const c = this.checks.get(b.id)
    if (c?.rev === this.world.revision) return c.ok
    const ok = this.integrity(b) >= 0.6
    this.checks.set(b.id, { rev: this.world.revision, ok })
    return ok
  }
  door(b: Building): XYZ {
    const t = template(b.kind, this.state.meta.profile),
      [x, z] = rotated(t.door.x, t.door.z, t.w, t.d, b.rot)
    return { x: b.x + x, y: footing(this.world, b.x + x, b.z + z, b.y + 1) ?? b.y + 1, z: b.z + z }
  }
  private inside(b: Building): XYZ {
    const r = this.rect(b)
    return { x: b.x + (r.w >> 1), y: b.y + 1, z: b.z + (r.d >> 1) }
  }
  private near(b: Building, far: number) {
    const r = this.rect(b),
      p = this.body
    return (
      Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - r.w), Math.max(b.z - p.z, 0, p.z - b.z - r.d)) <= far &&
      Math.abs(p.y - b.y) < 9
    )
  }
  // ---------------------------------------------------------------- residents
  get citizens() {
    return this.state.people.filter((p) => p.citizen)
  }
  get housing() {
    return this.state.buildings.reduce((n, b) => n + (this.done(b) ? buildings[b.kind].housing || 0 : 0), 0)
  }
  /** Why a person cannot settle yet, if anything stands in the way. */
  refusal(p: Person) {
    if (p.citizen) return 'Already lives here'
    if (this.citizens.length >= maxResidents)
      return 'This district already has its ' + maxResidents + ' represented residents'
    if (this.citizens.length >= this.housing)
      return this.housing
        ? 'Every bed is taken. Build a home first'
        : 'Nowhere to sleep. Raise a shelter first'
  }
  recruit(id: number): Result {
    const p = this.state.people.find((a) => a.id === id)
    if (!p) return no('They have moved on')
    const why = this.refusal(p)
    if (why) return no(why)
    p.citizen = true
    p.home = this.state.buildings.find(
      (b) =>
        buildings[b.kind].housing &&
        this.done(b) &&
        this.state.people.filter((a) => a.home === b.id).length < buildings[b.kind].housing!
    )?.id
    this.state.arrival = 2.5
    this.clearRoute(p)
    this.dirty()
    return yes(p.name + ' settles here as a ' + p.role + '.')
  }
  employ(id: number, role: Role): Result {
    const p = this.state.people.find((a) => a.id === id)
    if (!p?.citizen) return no('Invite them to settle first')
    p.role = role
    if (role !== 'farmer') p.farm = undefined
    this.clearRoute(p)
    this.dirty()
    return yes(p.name + ' now works as a ' + role + '.')
  }
  assign(id: number, farm: number): Result {
    const p = this.state.people.find((a) => a.id === id),
      f = this.state.farms.find((a) => a.id === farm)
    if (!p?.citizen) return no('Invite them to settle first')
    if (!f) return no('That plot no longer exists')
    for (const o of this.state.people) if (o.farm === farm && o !== p) o.farm = undefined
    p.role = 'farmer'
    p.farm = farm
    this.clearRoute(p)
    this.dirty()
    return yes(p.name + ' will work ' + this.farmName(f) + '.')
  }
  private clearRoute(p: Person) {
    this.paths.delete(p.id)
    this.stuck.delete(p.id)
    p.since = p.wait = 0
  }
  isStuck(p: Person) {
    return this.stuck.has(p.id)
  }
  route(p: Person) {
    return this.paths.get(p.id)?.nodes
  }
  private arrivals() {
    const s = this.state,
      g = this.eco.game()
    const n = this.citizens.length
    if (!n || n >= this.housing || n >= maxResidents || s.people.some((p) => !p.citizen)) return
    if ((s.store.rice || 0) + (s.store.millet || 0) < n || !g || g.stability < 30 || g.food < 25) return
    s.arrival -= (step * 24) / dayLength
    if (s.arrival > 0) return
    const pool = names(s.meta.place, s.meta.code),
      name = pool.find((a) => !s.people.some((p) => p.name === a)) || 'Traveller ' + s.nextId
    const at = safe(this.world, this.gen.spawn)
    const roles: Role[] = ['builder', 'gatherer', 'farmer', 'merchant', 'teacher', 'healer', 'guard']
    const role = roles.find((r) => !s.people.some((p) => p.role === r)) || 'farmer'
    s.people.push({
      id: s.nextId++,
      name,
      role,
      citizen: false,
      ...at,
      yaw: 0,
      task: 'Walking in from the road',
      wait: 0,
      since: 0,
    })
    s.arrival = 2.5
    this.say(name + ', a ' + role + ', has arrived and hopes to settle.', 'good')
    this.dirty()
  }
  /** The place people gather: the first shelter, or the old pavilion before one exists. */
  private hub(p: Person): XYZ {
    const b = this.state.buildings.find((a) => a.kind === 'shelter' && a.placed >= a.total)
    const c = b
      ? this.door(b)
      : { x: this.gen.pavilion.x + 2, y: this.gen.pavilion.y + 1, z: this.gen.pavilion.z + 7 }
    const spots = [
        [0, 0],
        [1, 1],
        [-1, 1],
        [2, 0],
        [-2, 0],
        [0, 2],
        [2, 2],
        [-2, 2],
        [3, 1],
        [-3, 1],
        [1, 3],
        [-1, 3],
      ],
      [i, k] = spots[p.id % spots.length]
    return this.footNear(c.x + i, c.y, c.z + k) || c
  }
  private footNear(x: number, y: number, z: number): XYZ | undefined {
    for (const [i, k] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ]) {
      const f = footing(this.world, x + i, z + k, y)
      if (f !== undefined) return { x: x + i, y: f, z: z + k }
    }
  }
  private storePoint(p: Person): XYZ {
    const b = this.state.buildings.find((a) => a.kind === 'store' && this.done(a))
    return b ? this.door(b) : this.hub(p)
  }
  private goal(p: Person): Goal {
    const s = this.state,
      h = this.hour,
      hub = this.hub(p),
      idle = (label: string): Goal => ({ ...hub, key: 'hub', label })
    if (!p.citizen) {
      if (p.id !== 1) return idle('Hoping to settle here')
      if (h >= 20.5 || h < 5.5) return idle('Resting under the pavilion')
      if (s.met) return idle('Waiting by the path')
      // The first farmer paces between the old pavilion and the empty ground beside the water.
      const plot = this.footNear(this.gen.plot.x + 1, 21, this.gen.plot.z + 1)
      return plot && Math.floor(this.seconds / 26) % 2 === 0
        ? { ...plot, key: 'plot', label: 'Walking to an empty plot' }
        : idle('Looking for a dry place to rest')
    }
    if (h >= 20.5 || h < 5.5) {
      const b = s.buildings.find((a) => a.id === p.home)
      return b && this.done(b)
        ? { ...this.inside(b), key: 'home', label: 'Resting at home' }
        : idle('Resting outdoors')
    }
    if (h >= 18.5) return idle('Sharing the evening meal')
    const job = (kind: BuildingKind[], label: string, need: string): Goal => {
      const b = s.buildings.find((a) => kind.includes(a.kind) && this.done(a))
      if (!b) return idle(need)
      const to = this.footNear(this.inside(b).x, b.y + 1, this.inside(b).z) || this.door(b)
      return { ...to, key: 'work' + b.id, label }
    }
    switch (p.role) {
      case 'farmer': {
        const f = s.farms.find((a) => a.id === p.farm)
        if (!f) return idle('Waiting for a plot')
        const i = f.cells.findIndex((v) => v >= 3),
          bare = f.cells.findIndex((v) => v < 0),
          cell = i >= 0 ? i : bare
        if (cell >= 0)
          return {
            x: f.x + (cell % 3),
            y: f.y + 1,
            z: f.z + Math.floor(cell / 3),
            cell,
            act: 'farm',
            key: 'farm' + f.id + ':' + cell,
            label: (i >= 0 ? 'Harvesting ' : 'Planting ') + this.farmName(f),
          }
        const side = this.footNear(f.x - 1, f.y + 1, f.z + 1) || hub
        return {
          ...side,
          key: 'tend' + f.id,
          label: 'Tending ' + this.farmName(f) + ' · ' + this.ripeness(f) + '% grown',
        }
      }
      case 'builder': {
        const b = s.buildings.find((a) => a.placed < a.total)
        if (b)
          return {
            ...this.door(b),
            key: 'site' + b.id,
            act: 'build',
            label: 'Raising the ' + buildings[b.kind].name.toLowerCase(),
          }
        return job(['workshop'], 'Working at the bench', 'Ready for the next building')
      }
      case 'gatherer': {
        if (p.carrying)
          return {
            ...this.storePoint(p),
            key: 'store',
            act: 'deliver',
            label: 'Carrying timber to the store',
          }
        if (this.stored >= this.capacity) return idle('The village store is full')
        const [x, z] = this.gen.starters[(p.id + Math.floor(s.clock)) % this.gen.starters.length]
        const to = this.footNear(x + 1, 22, z + 1)
        return to
          ? { ...to, key: 'lot' + x, act: 'gather', label: 'Gathering timber and fibre' }
          : idle('Looking for woodland')
      }
      case 'merchant':
        return job(['market'], 'Trading at the stall', 'Needs a market stall')
      case 'teacher':
        return job(['school', 'study'], 'Teaching a class', 'Needs a school')
      case 'healer':
        return job(['care'], 'Tending the care house', 'Needs a care house')
      case 'guard': {
        const i = (Math.floor(this.seconds / 18) + p.id) % 4,
          to = this.footNear(hub.x + [14, 0, -10, 0][i], hub.y, hub.z + [0, 14, 0, -14][i])
        return to ? { ...to, key: 'patrol' + i, label: 'Walking the settlement edge' } : idle('Keeping watch')
      }
    }
  }
  ripeness(f: Farm) {
    return Math.round((f.cells.reduce((n, v) => n + Math.max(0, Math.min(3, v)), 0) / 27) * 100)
  }
  private live(p: Person, dt: number) {
    if (this.attention === p.id) {
      p.yaw = Math.atan2(-(this.body.x - p.x), -(this.body.z - p.z))
      return
    }
    const g = this.goal(p)
    if (!this.approach(p, g, dt)) return
    p.task = g.label
    if (!g.act) return
    p.since += dt * (this.state.hungry ? 0.6 : 1)
    if (g.act === 'farm') {
      if (p.since < farmRules.labour) return
      p.since = 0
      const f = this.state.farms.find((a) => a.id === p.farm)!
      if (f.cells[g.cell!] < 0) this.plant(f, g.cell!)
      else if (this.stock(f.crop, 1)) this.harvest(f, g.cell!, p)
      else p.task = 'The village store is full'
    } else if (g.act === 'build') {
      if (p.since < 0.4) return
      p.since = 0
      const b = this.state.buildings.find((a) => a.placed < a.total)!
      if (this.advance(b, 1)) this.finished(b)
    } else if (g.act === 'gather') {
      if (p.since < 9) return
      p.since = 0
      p.carrying = 2
    } else {
      this.stock('wood', p.carrying || 0)
      this.stock('fibre', 1)
      p.carrying = undefined
      p.since = 0
      this.dirty()
    }
  }
  /** Moves a person along a route. Returns true on arrival. */
  private approach(p: Person, g: Goal, dt: number) {
    if (Math.hypot(p.x - g.x - 0.5, p.z - g.z - 0.5) < 0.22 && Math.abs(p.y - g.y) < 1.3) {
      this.paths.delete(p.id)
      this.stuck.delete(p.id)
      p.y = this.world.solid(g.x, g.y - 1, g.z) ? g.y : p.y
      return true
    }
    let way = this.paths.get(p.id)
    if (way?.key !== g.key) {
      const s = this.stuck.get(p.id)
      if (s && s.key === g.key && this.seconds < s.until && s.rev === this.world.revision) return false
      // One search per step keeps a crowd of residents cheap.
      if (this.routed) return false
      this.routed = true
      const nodes = route(this.world, p, g)
      if (!nodes) {
        this.stuck.set(p.id, { key: g.key, rev: this.world.revision, until: this.seconds + 4 })
        this.paths.delete(p.id)
        p.task = 'Route blocked · ' + g.label.toLowerCase()
        // Someone who cannot reach even the village centre is boxed in, and finds a way out after a while.
        if (++p.wait > 5) {
          p.wait = 0
          if (!route(this.world, p, this.hub(p), 9000, 2)) this.relocate(p)
        }
        return false
      }
      this.stuck.delete(p.id)
      p.wait = 0
      way = { key: g.key, nodes }
      this.paths.set(p.id, way)
    }
    if (!g.act || g.act === 'farm') p.task = g.label
    const n = way.nodes[0] || { x: g.x + 0.5, y: g.y, z: g.z + 0.5 }
    if (way.nodes.length && !standable(this.world, Math.floor(n.x), n.y, Math.floor(n.z))) {
      this.paths.delete(p.id)
      return false
    }
    const dx = n.x - p.x,
      dz = n.z - p.z,
      dist = Math.hypot(dx, dz)
    const pace =
      residentSpeed *
      (isWater(this.world.get(Math.floor(p.x), Math.floor(p.y + 0.2), Math.floor(p.z))) ? 0.6 : 1) *
      dt
    if (dist > 0.01) p.yaw = Math.atan2(-dx, -dz)
    if (dist <= pace) {
      p.x = n.x
      p.z = n.z
      p.y = n.y
      way.nodes.shift()
    } else {
      p.x += (dx / dist) * pace
      p.z += (dz / dist) * pace
      p.y += Math.max(-7 * dt, Math.min(7 * dt, n.y - p.y))
    }
    return false
  }
  isMoving(p: Person) {
    return this.attention !== p.id && this.paths.has(p.id)
  }
  // ---------------------------------------------------------------- crops
  private cropBlock = (v: number) => (v < 0 ? B.air : v < 1.2 ? B.crop1 : v < 3 ? B.crop2 : B.crop3)
  private plant(f: Farm, i: number) {
    f.cells[i] = 0
    this.world.set(f.x + (i % 3), f.y + 1, f.z + Math.floor(i / 3), B.crop1)
    this.dirty()
  }
  private harvest(f: Farm, i: number, by?: Person) {
    f.cells[i] = -1
    f.yield++
    this.world.set(f.x + (i % 3), f.y + 1, f.z + Math.floor(i / 3), B.air)
    // Cells ripen in the order they were planted, so a cycle is nine cells brought in, not an empty plot.
    if (f.yield % 9 === 0) {
      f.cycles++
      if (by)
        this.say(
          by.name +
            ' brought in a harvest. The village store holds ' +
            (this.state.store[f.crop] || 0) +
            ' ' +
            f.crop +
            '. The national food index is separate.',
          'good'
        )
    }
    this.dirty()
  }
  private grow(dt: number) {
    if (!this.state.farms.length) return
    const rate = ((dt * 3) / farmRules.grow) * growth[this.season]
    for (const f of this.state.farms)
      for (let i = 0; i < 9; i++) {
        const v = f.cells[i]
        if (v < 0 || v >= 3) continue
        const next = (f.cells[i] = Math.min(3, v + rate))
        const b = this.cropBlock(next)
        if (b !== this.cropBlock(v)) this.world.set(f.x + (i % 3), f.y + 1, f.z + Math.floor(i / 3), b)
      }
  }
  // ---------------------------------------------------------------- what is close by
  target(): Target | undefined {
    const b = this.body,
      look = this.look
    let best: { score: number; p: Person } | undefined
    for (const p of this.state.people) {
      const dx = p.x - b.x,
        dz = p.z - b.z,
        d = Math.hypot(dx, dz)
      if (d > 3.6 || Math.abs(p.y - b.y) > 3) continue
      const facing = d < 0.8 ? 1 : (dx * look.x + dz * look.z) / (d * (Math.hypot(look.x, look.z) || 1))
      const score = facing - d * 0.12
      if (facing > 0.25 && (!best || score > best.score)) best = { score, p }
    }
    if (best) return { type: 'person', id: best.p.id, label: 'Talk to ' + best.p.name }
    const near = (test: (a: Building) => boolean, far: number) =>
      this.state.buildings.find((a) => test(a) && this.near(a, far))
    const site = near((a) => a.placed < a.total, 4)
    if (site)
      return {
        type: 'site',
        id: site.id,
        label:
          'Work on the ' +
          buildings[site.kind].name.toLowerCase() +
          ' · ' +
          Math.floor((site.placed / site.total) * 100) +
          '%',
      }
    const market = near((a) => a.kind === 'market' && this.done(a), 3.5)
    if (market) return { type: 'market', id: market.id, label: 'Trade at the stall' }
    const f = this.state.farms.find(
      (a) =>
        Math.hypot(Math.max(a.x - b.x, 0, b.x - a.x - 3), Math.max(a.z - b.z, 0, b.z - a.z - 3)) < 1.2 &&
        Math.abs(a.y + 1 - b.y) < 3
    )
    if (f) return { type: 'farm', id: f.id, label: 'Inspect ' + this.farmName(f) }
    const store = near((a) => (a.kind === 'store' || !!buildings[a.kind].housing) && this.done(a), 2.6)
    if (store)
      return {
        type: 'store',
        id: store.id,
        label: store.kind === 'store' ? 'Open the granary' : 'Open the store or rest',
      }
  }
  /** Distance from the player to the nearest open water, for guidance only. */
  get toWater() {
    return Math.abs(this.body.x - this.gen.channel(this.body.z))
  }
  get atEdge() {
    const { x, z } = this.body
    return Math.min(x, z, span - x, span - z) < margin + 3
  }
}
