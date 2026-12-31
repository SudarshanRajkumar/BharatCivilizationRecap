import { B, isSolid } from './blocks'
import { fbm, hash, noise, rand, smooth } from './noise'
import { shapes, worldSeed, type Profile } from './places'
import type { Terrain } from './dem'
import type { Pos } from '../atlas'
export const chunk = 16
export const height = 64
/** Playable width in blocks. Terrain continues past the edge so the horizon never ends in a cliff. */
export const span = 256
export const margin = 8
export const waterTop = 19
const base = 20
const cx = 128
export type Meta = {
  place: number
  name: string
  code: string
  pos: Pos
  seed: number
  generator: number
  profile: Profile
  terrain: Terrain
}
export type XYZ = { x: number; y: number; z: number }
export const at = (x: number, y: number, z: number) => (y << 8) | (z << 4) | x
const west = [118, 216] as const
type Column = {
  h: number
  top: number
  sub: number
  wet: number
  d: number
  s: number
  k: number
  bund: boolean
  decor: number
}

/**
 * Pure, order-independent terrain. Every block depends only on the recorded world metadata and its
 * coordinates, so chunks can be visited in any order and a saved world never moves.
 */
export class Generator {
  readonly seed: number
  readonly shape
  readonly spawn: XYZ & { yaw: number }
  readonly shore: { x: number; z: number }
  readonly pavilion: XYZ
  readonly bridge: { x0: number; x1: number; z: number }
  readonly plot: { x: number; z: number }
  private hillScale: number
  private trees = new Map<number, [number, number, number, number][]>()
  constructor(readonly meta: Meta) {
    this.seed = worldSeed(meta.seed, meta.place, meta.generator)
    this.shape = shapes[meta.profile]
    this.hillScale = Math.max(0.75, Math.min(1.2, 0.75 + meta.terrain.relief / 2200))
    const sz = 196,
      sx = Math.round(this.channel(sz)) - 25,
      wz = 180
    this.shore = { x: Math.round(this.channel(wz)) - 3, z: wz }
    const c152 = Math.round(this.channel(152))
    this.pavilion = { x: c152 - 19, y: base, z: 149 }
    this.plot = { x: Math.round(this.channel(166)) - 9, z: 165 }
    this.bridge = { x0: Math.round(this.channel(141)) - 6, x1: Math.round(this.channel(141)) + 6, z: 140 }
    this.spawn = {
      x: sx + 0.5,
      z: sz + 0.5,
      y: this.column(sx, sz).h + 1,
      yaw: Math.atan2(-(this.shore.x - sx), -(wz - sz)),
    }
  }
  /** Centre line of the watercourse at a given z. */
  channel(z: number) {
    const p = (this.seed % 628) / 100
    return cx + 9 * Math.sin(z * 0.034 + p) + 4 * Math.sin(z * 0.083 + p * 1.7)
  }
  private hill(x: number, z: number, d: number) {
    const g = this.shape,
      wobble = (noise(this.seed, x / 34, z / 34, 11) - 0.5) * 26
    // The northern end closes in, so the water seems to arrive from a gap in the hills.
    const north = smooth(74, -20, z) * 26
    return smooth(g.hillFrom, g.hillFrom + 62, d + wobble + north)
  }
  column(x: number, z: number): Column {
    const g = this.shape,
      { seed } = this
    const s = x + 0.5 - this.channel(z),
      d = Math.abs(s)
    const profile = this.meta.profile
    const common = s < 0 && z >= west[0] && z <= west[1] && d < 40
    const c: Column = { h: base, top: B.grass, sub: B.soil, wet: 0, d, s, k: 0, bund: false, decor: 0 }
    if (g.ground === 'dry' || g.ground === 'laterite') c.top = d < 26 ? B.grass : B.drygrass
    if (g.ground === 'laterite') c.sub = B.laterite
    if (g.ground === 'sand') {
      const lush = d + noise(seed, x / 9, z / 9, 5) * 9 < 20
      c.top = lush ? B.grass : B.sand
      c.sub = lush ? B.soil : B.sand
    }
    if (d < 4.2) {
      c.h = d < 1.7 ? 16 : d < 2.9 ? 17 : 18
      c.top = c.sub = d < 2.9 ? B.clay : B.sand
      c.wet = B.water
      return c
    }
    const sea = profile === 'coast' ? smooth(66, 84, s + (noise(seed, x / 21, z / 21, 8) - 0.5) * 16) : 0
    if (sea > 0) {
      c.h = Math.round(base + 1 - sea * 8)
      c.top = c.sub = B.sand
      if (c.h < waterTop) c.wet = B.water
      if (c.h === waterTop) c.h = base
      return c
    }
    const beach = profile === 'coast' && s > 58
    if (beach) c.top = c.sub = B.sand
    const bank = 13
    let level = 0
    if (!common && g.maxLevel)
      level = Math.max(0, Math.min(g.maxLevel, Math.floor((d - bank) / g.terraceW) + 1))
    if (common && d > 28) level = Math.floor((d - 28) / 4) + 1
    const k = (c.k = common ? 0 : this.hill(x, z, d))
    const rough = fbm(seed, (x / 44) * g.hillRough, (z / 44) * g.hillRough, 20)
    let h = base + level + k * g.hillAmp * this.hillScale * (0.42 + rough * 1.15)
    if (profile === 'desert' && d > 24)
      h +=
        Math.max(0, Math.sin(x * 0.11 + noise(seed, x / 40, z / 40, 31) * 9)) *
        2.4 *
        smooth(24, 50, d) *
        (common ? 0 : 1)
    if (common) {
      const sx = this.channel(196) - 25,
        r2 = (x - sx) ** 2 + (z - 196) ** 2
      h += 4.4 * Math.exp(-r2 / 210)
    }
    c.h = Math.max(base, Math.min(58, Math.round(h)))
    if (k > 0.25 && rough > 0.63 && profile !== 'desert') c.top = c.sub = B.stone
    if (profile === 'mountain' && c.h > 47) c.top = B.snow
    // Stepped paddies with raised earthen bunds.
    if (g.paddies && !common && k < 0.04 && level > 0 && level <= g.maxLevel && !beach && d > bank) {
      const u = (d - bank) % g.terraceW,
        v = ((z % 15) + 15) % 15
      c.bund = u < 1.3 || v < 1 || (g.terraceW > 8 && u > g.terraceW - 0.6)
      // Ridge terraces are held up by dry-stone walls, with grass finding its way in.
      const wall = profile === 'ridge' && u < 1.3 && rand(seed, x, z, 43) < 0.62
      if (c.bund) c.top = v < 1 && u > 1.3 ? B.path : wall ? B.cobble : B.grass
      else {
        c.h -= 1
        c.top = B.mud
        c.wet =
          hash(seed, Math.floor((d - bank) / g.terraceW) * Math.sign(s), Math.floor(z / 15), 41) % 7
            ? B.rice
            : B.paddy
        if (c.wet === B.rice && rand(seed, x, z, 42) < 0.06) c.wet = B.paddy
      }
    }
    // Earthen paths: a bank path on both sides and the walk from the arrival point to the water.
    const bankPath = d > 10.2 && d < 11.8
    if ((bankPath && !beach) || this.onWalk(x + 0.5, z + 0.5)) {
      if (c.wet) c.h += 1
      c.top = B.path
      c.sub = B.soil
      c.wet = 0
    }
    return c
  }
  private onWalk(x: number, z: number) {
    const sz = 196,
      sx = this.channel(sz) - 24.5
    const lines = [
      [sx, sz, this.shore.x, this.shore.z],
      [this.pavilion.x + 2.5, 154.5, this.bridge.x0, 141.5],
    ]
    for (const [ax, az, bx, bz] of lines) {
      const dx = bx - ax,
        dz = bz - az,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 1.15) return true
    }
    return false
  }
  /** Ground kept open for the arrival view, the first plot, the shelter and the pavilion. */
  private clear(x: number, z: number) {
    const s = x - this.channel(z)
    if (z > 134 && z < 202 && s < -4 && s > -24) return true
    return Math.abs(z - 141) < 4 && Math.abs(s) < 16
  }
  /** Tree roots in one 5 x 5 cell: x, z, kind index and height. */
  private treesIn(cellX: number, cellZ: number) {
    const key = (cellX + 512) * 2048 + cellZ + 512
    let list = this.trees.get(key)
    if (list) return list
    list = []
    const { seed, shape: g } = this
    const x = cellX * 5 + 1 + (hash(seed, cellX, cellZ, 51) % 3),
      z = cellZ * 5 + 1 + (hash(seed, cellX, cellZ, 52) % 3)
    const add = (tx: number, tz: number, kind: number) => {
      const c = this.column(tx, tz)
      if (!c.wet && !c.bund && c.top !== B.path && c.top !== B.stone && c.h < 57)
        list!.push([tx, tz, kind, 4 + (hash(seed, tx, tz, 53) % 3)])
    }
    const near = this.starters.find(
      ([tx, tz]) => Math.floor(tx / 5) === cellX && Math.floor(tz / 5) === cellZ
    )
    if (near) add(near[0], near[1], 0)
    else if (!this.clear(x, z)) {
      const c = this.column(x, z)
      const grove = noise(seed, x / 23, z / 23, 54)
      const p =
        c.k > 0.05 ? g.density * (0.45 + grove) : c.d < 13 ? g.density * 0.22 : g.density * 0.3 * grove
      if (rand(seed, cellX, cellZ, 55) < p) {
        const pick = c.k > 0.55 ? 3 : Math.floor(noise(seed, x / 17, z / 17, 56) * 3.6)
        add(x, z, pick % g.trees.length)
      }
    }
    if (this.trees.size > 9000) this.trees.clear()
    this.trees.set(key, list)
    return list
  }
  /** Trees that always stand within a short walk of the arrival point. */
  get starters(): [number, number][] {
    const x = Math.round(this.channel(196)) - 25
    return [
      [x - 8, 190],
      [x - 5, 203],
      [x + 5, 206],
      [x - 13, 197],
      [x - 14, 206],
      [x + 11, 208],
    ]
  }
  /** Exposed stone beside the arrival path. */
  get outcrop(): [number, number, number][] {
    const x = Math.round(this.channel(196)) - 25,
      list: [number, number, number][] = []
    for (const [i, j, h] of [
      [4, 4, 1],
      [5, 4, 2],
      [6, 4, 1],
      [5, 5, 1],
      [4, 5, 1],
      [-4, -7, 1],
      [-5, -7, 2],
      [-5, -8, 1],
      [-4, -8, 1],
    ])
      list.push([x + i, 196 + j, h])
    return list
  }
  generate(cX: number, cZ: number): Uint8Array {
    const data = new Uint8Array(chunk * chunk * height)
    const ox = cX * chunk,
      oz = cZ * chunk,
      { seed } = this
    const put = (x: number, y: number, z: number, b: number, soft = false) => {
      const i = x - ox,
        j = z - oz
      if (i < 0 || j < 0 || i >= chunk || j >= chunk || y < 1 || y >= height) return
      const a = at(i, y, j)
      if (soft && data[a] !== B.air && isSolid(data[a])) return
      data[a] = b
    }
    for (let j = 0; j < chunk; j++)
      for (let i = 0; i < chunk; i++) {
        const x = ox + i,
          z = oz + j,
          c = this.column(x, z)
        for (let y = 0; y < c.h - 3; y++) data[at(i, y, j)] = B.stone
        for (let y = Math.max(0, c.h - 3); y < c.h; y++) data[at(i, y, j)] = c.sub
        data[at(i, c.h, j)] = c.top
        if (c.wet === B.water) for (let y = c.h + 1; y <= waterTop; y++) data[at(i, y, j)] = B.water
        else if (c.wet) data[at(i, c.h + 1, j)] = c.wet
        else if ([B.grass, B.drygrass].includes(c.top as 1)) {
          const r = rand(seed, x, z, 61),
            open = this.clear(x, z)
          if (c.d < 5.6 && c.d > 4.3 && r < 0.4 && !open) data[at(i, c.h + 1, j)] = B.reed
          else if (r < (open ? 0.07 : 0.17)) data[at(i, c.h + 1, j)] = B.tallgrass
          else if (r > (open ? 0.988 : 0.975)) data[at(i, c.h + 1, j)] = B.flower
        }
      }
    for (const [x, z, h] of this.outcrop) {
      const y = this.column(x, z).h
      for (let n = 0; n <= h; n++) put(x, y + n, z, B.stone)
    }
    this.scatterStone(ox, oz, put)
    for (let a = Math.floor((ox - 4) / 5); a <= Math.floor((ox + 19) / 5); a++)
      for (let b = Math.floor((oz - 4) / 5); b <= Math.floor((oz + 19) / 5); b++)
        for (const t of this.treesIn(a, b)) this.tree(t, put)
    this.structures(put)
    return data
  }
  private scatterStone(ox: number, oz: number, put: Put) {
    for (let a = Math.floor(ox / 16) - 1; a <= Math.floor(ox / 16) + 1; a++)
      for (let b = Math.floor(oz / 16) - 1; b <= Math.floor(oz / 16) + 1; b++) {
        if (rand(this.seed, a, b, 71) > 0.4) continue
        const x = a * 16 + (hash(this.seed, a, b, 72) % 16),
          z = b * 16 + (hash(this.seed, a, b, 73) % 16),
          c = this.column(x, z)
        if (c.wet || c.bund || c.top === B.path || this.clear(x, z)) continue
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [-1, 0],
        ]) {
          const q = this.column(x + i, z + j)
          if (q.wet) continue
          for (let n = 0; n <= (i || j ? 0 : 1) + 1; n++) put(x + i, q.h + n, z + j, B.stone)
        }
      }
  }
  private tree([x, z, index, size]: [number, number, number, number], put: Put) {
    const kind = this.shape.trees[index],
      y = this.column(x, z).h + 1,
      r = (i: number, j: number) => rand(this.seed, x + i, z + j, 80)
    if (kind === 'round') {
      for (let dy = size - 2; dy <= size + 1; dy++) {
        const w = dy > size ? 1 : 2
        for (let i = -w; i <= w; i++)
          for (let j = -w; j <= w; j++)
            if (Math.abs(i) + Math.abs(j) < w * 2 || r(i * 3 + dy, j) > 0.62)
              put(x + i, y + dy, z + j, B.leaves, true)
      }
      for (let n = 0; n < size; n++) put(x, y + n, z, B.log)
    } else if (kind === 'bamboo') {
      for (const [i, j, k] of [
        [0, 0, 4],
        [1, 0, 2],
        [-1, 1, 3],
        [0, -1, 1],
        [1, 1, 3],
      ]) {
        const c = this.column(x + i, z + j)
        if (c.wet || c.top === B.path) continue
        const top = c.h + 1 + size + k
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          for (let n = 0; n < 3; n++)
            if (n < 2 || !(a || b)) put(x + i + a, top - n, z + j + b, B.bambooLeaf, true)
        for (let yy = c.h + 1; yy < top; yy++) put(x + i, yy, z + j, B.bamboo)
      }
    } else if (kind === 'pine') {
      const h = size + 3
      for (let dy = 2; dy <= h + 1; dy++) {
        const w = dy > h ? 0 : dy > h - 2 ? 1 : (h - dy) % 2 ? 1 : 2
        for (let i = -w; i <= w; i++)
          for (let j = -w; j <= w; j++)
            if (Math.abs(i) + Math.abs(j) <= w + (w > 1 ? 1 : 0)) put(x + i, y + dy, z + j, B.needles, true)
      }
      for (let n = 0; n < h; n++) put(x, y + n, z, B.pine)
    } else if (kind === 'palm') {
      const h = size + 3
      for (let n = 0; n < h; n++) put(x, y + n, z, B.log)
      put(x, y + h, z, B.frond, true)
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]) {
        put(x + i, y + h, z + j, B.frond, true)
        put(x + i * 2, y + h - 1, z + j * 2, B.frond, true)
      }
    } else {
      const h = Math.min(4, size - 1)
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++)
          if (Math.hypot(i, j) < 2.6 + r(i, j)) put(x + i, y + h, z + j, B.acacia, true)
      for (let n = 0; n < h; n++) put(x, y + n, z, B.log)
    }
  }
  /** The old field pavilion and the footbridge that belong to the landscape. */
  private structures(put: Put) {
    const { x, z } = this.pavilion,
      y = base + 1
    for (let i = -1; i < 7; i++)
      for (let j = -1; j < 6; j++) {
        for (let n = 0; n < 7; n++) put(x + i, y + n, z + j, B.air)
        const inner = i >= 0 && i < 6 && j >= 0 && j < 5
        if (inner) put(x + i, base, z + j, B.plank)
      }
    for (const [i, j] of [
      [0, 0],
      [5, 0],
      [0, 4],
      [5, 4],
    ])
      for (let n = 0; n < 3; n++) put(x + i, y + n, z + j, B.post)
    for (let i = 1; i < 5; i++) put(x + i, y, z, B.plank)
    for (let i = -1; i < 7; i++)
      for (let n = 0; n < 4; n++) {
        put(x + i, y + 3 + n, z - 1 + n, B.thatch)
        put(x + i, y + 3 + n, z + 5 - n, B.thatch)
      }
    put(x + 2, y + 2, z, B.lantern)
    const b = this.bridge
    for (let i = b.x0; i <= b.x1; i++) {
      for (let j = 0; j < 3; j++) {
        put(i, base, b.z + j, B.plank)
        for (let n = 1; n < 4; n++) put(i, base + n, b.z + j, B.air)
      }
      if ((i - b.x0) % 4 === 0)
        for (const j of [0, 2]) {
          put(i, base + 1, b.z + j, B.post)
          for (let yy = 15; yy < base; yy++) put(i, yy, b.z + j, B.post)
        }
    }
  }
}
type Put = (x: number, y: number, z: number, b: number, soft?: boolean) => void
