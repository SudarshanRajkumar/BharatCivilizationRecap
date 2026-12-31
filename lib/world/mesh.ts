import { B, blocks, textures, type Block } from './blocks'
import { chunk, height } from './generate'
import { rand } from './noise'
import type { Voxels } from './voxels'
/** One batch per material. Positions are local to the chunk. */
export type Batch = {
  position: Float32Array
  normal: Int8Array
  uv: Float32Array
  color: Uint8Array
  data: Float32Array
  index: Uint32Array
  count: number
}
export type ChunkMesh = { solid?: Batch; leaf?: Batch; plant?: Batch; water?: Batch; top: number }
const layer = Object.fromEntries(textures.map((t, i) => [t, i])) as Record<string, number>
const tables = blocks.map((b) => ({ top: layer[b.tex[0]], side: layer[b.tex[1]], bottom: layer[b.tex[2]] }))
const opaque = blocks.map((b) => (b.kind === 'cube' ? 1 : 0)),
  kinds = blocks.map((b) => b.kind)
// Six faces: normal, then four corners counter-clockwise from outside, starting at the lower left.
const faces: { n: [number, number, number]; c: [number, number, number][] }[] = [
  {
    n: [1, 0, 0],
    c: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    n: [-1, 0, 0],
    c: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    n: [0, 1, 0],
    c: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
  },
  {
    n: [0, -1, 0],
    c: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
  {
    n: [0, 0, 1],
    c: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    n: [0, 0, -1],
    c: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  },
]
const uvs = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]
const pad = chunk + 2,
  area = pad * pad
const at = (x: number, y: number, z: number) => (y + 1) * area + (z + 1) * pad + x + 1
const light = [0.46, 0.66, 0.84, 1]
// Offsets used for ambient occlusion, worked out once per face corner.
const occlusion = faces.map(({ n, c }) => {
  const axes = [0, 1, 2].filter((a) => !n[a])
  return c.map((corner) => {
    const s = axes.map((a) => {
      const v = [0, 0, 0]
      v[a] = corner[a] ? 1 : -1
      return v
    })
    const off = (v: number[]) => (v[1] + n[1]) * area + (v[2] + n[2]) * pad + v[0] + n[0]
    return [off(s[0]), off(s[1]), off([s[0][0] + s[1][0], s[0][1] + s[1][1], s[0][2] + s[1][2]])]
  })
})
class Builder {
  p: number[] = []
  n: number[] = []
  u: number[] = []
  c: number[] = []
  d: number[] = []
  i: number[] = []
  quad(
    corners: number[][],
    n: readonly number[],
    shades: number[],
    tex: number,
    sway: number | number[],
    flip = false
  ) {
    const base = this.p.length / 3
    for (let k = 0; k < 4; k++) {
      this.p.push(corners[k][0], corners[k][1], corners[k][2])
      this.n.push(n[0] * 127, n[1] * 127, n[2] * 127)
      this.u.push(uvs[k][0], uvs[k][1])
      const s = Math.max(0, Math.min(255, shades[k] * 255))
      this.c.push(s, s, s)
      this.d.push(tex, typeof sway === 'number' ? sway : sway[k])
    }
    if (flip) this.i.push(base + 1, base + 2, base + 3, base + 1, base + 3, base)
    else this.i.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  done(): Batch | undefined {
    if (!this.i.length) return
    return {
      position: new Float32Array(this.p),
      normal: new Int8Array(this.n),
      uv: new Float32Array(this.u),
      color: new Uint8Array(this.c),
      data: new Float32Array(this.d),
      index: new Uint32Array(this.i),
      count: this.i.length,
    }
  }
}
const cells = new Uint8Array(area * (height + 2))
export function mesh(world: Voxels, cx: number, cz: number): ChunkMesh {
  // Copy the chunk with a one-block border so faces and shading agree across seams.
  cells.fill(B.air)
  let top = 0
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) {
      const src = world.chunk(cx + dx, cz + dz)
      const x0 = dx < 0 ? 15 : 0,
        x1 = dx > 0 ? 0 : 15,
        z0 = dz < 0 ? 15 : 0,
        z1 = dz > 0 ? 0 : 15
      for (let y = 0; y < height; y++)
        for (let z = z0; z <= z1; z++)
          for (let x = x0; x <= x1; x++) {
            const b = src[(y << 8) | (z << 4) | x]
            if (!b) continue
            cells[at(x + dx * 16, y, z + dz * 16)] = b
            if (y > top) top = y
          }
    }
  cells.fill(B.stone, 0, area)
  const solid = new Builder(),
    leaf = new Builder(),
    plant = new Builder(),
    water = new Builder()
  const ox = cx * chunk,
    oz = cz * chunk
  const shade = [1, 1, 1, 1]
  for (let y = 0; y <= top; y++)
    for (let z = 0; z < chunk; z++)
      for (let x = 0; x < chunk; x++) {
        const i = at(x, y, z),
          b: Block = cells[i]
        if (!b) continue
        const kind = kinds[b],
          info = blocks[b],
          tone = 0.94 + rand(3, ox + x, oz + z, y) * 0.1
        if (kind === 'cube' || kind === 'cutout') {
          const out = kind === 'cube' ? solid : leaf
          for (let f = 0; f < 6; f++) {
            const { n, c } = faces[f],
              nb = cells[i + n[1] * area + n[2] * pad + n[0]]
            if (opaque[nb] || (kind === 'cutout' && nb === b)) continue
            for (let k = 0; k < 4; k++) {
              const o = occlusion[f][k],
                a = opaque[cells[i + o[0]]],
                q = opaque[cells[i + o[1]]]
              shade[k] = light[a && q ? 0 : 3 - a - q - opaque[cells[i + o[2]]]] * tone
            }
            const t = tables[b]
            out.quad(
              c.map((v) => [x + v[0], y + v[1], z + v[2]]),
              n,
              shade,
              f === 2 ? t.top : f === 3 ? t.bottom : t.side,
              info.sway || 0,
              shade[0] + shade[2] < shade[1] + shade[3]
            )
          }
        } else if (kind === 'pillar') {
          const m = info.inset || 0.25
          for (let f = 0; f < 6; f++) {
            const { n, c } = faces[f],
              nb = cells[i + n[1] * area + n[2] * pad + n[0]]
            if (n[1] && (opaque[nb] || nb === b)) continue
            const s = (f === 3 ? 0.6 : 0.95) * tone
            solid.quad(
              c.map((v) => [x + m + v[0] * (1 - m * 2), y + v[1], z + m + v[2] * (1 - m * 2)]),
              n,
              [s, s, s, s],
              f === 2 ? tables[b].top : f === 3 ? tables[b].bottom : tables[b].side,
              0
            )
          }
        } else if (kind === 'cross') {
          const j = (rand(4, ox + x, oz + z, 1) - 0.5) * 0.24,
            k = (rand(4, ox + x, oz + z, 2) - 0.5) * 0.24,
            crop = b === B.crop1 || b === B.crop2 || b === B.crop3 || b === B.rice
          const h = crop ? 0.96 : 0.72 + rand(4, ox + x, oz + z, 3) * 0.34,
            low = b === B.rice ? 0.1 : 0
          const sway = [0, 0, info.sway || 0, info.sway || 0]
          for (const [a, c] of [
            [0.1, 0.9],
            [0.9, 0.1],
          ])
            plant.quad(
              [
                [x + 0.1 + j, y - low, z + a + k],
                [x + 0.9 + j, y - low, z + c + k],
                [x + 0.9 + j, y + h - low, z + c + k],
                [x + 0.1 + j, y + h - low, z + a + k],
              ],
              [0, 1, 0],
              [0.7 * tone, 0.7 * tone, tone, tone],
              tables[b].side,
              sway
            )
          if (b === B.rice) sheet(water, x, y, z)
        } else if (kind === 'sheet') sheet(water, x, y, z)
        else if (kind === 'liquid') {
          const above = cells[i + area],
            open = kinds[above] !== 'liquid',
            y1 = open ? 0.86 : 1
          for (let f = 0; f < 6; f++) {
            if (f === 3) continue
            const { n, c } = faces[f],
              nb = cells[i + n[1] * area + n[2] * pad + n[0]]
            if (f === 2 ? !open : opaque[nb] || kinds[nb] === 'liquid' || kinds[nb] === 'cutout') continue
            water.quad(
              c.map((v) => [x + v[0], y + (v[1] ? y1 : 0), z + v[2]]),
              n,
              [1, 1, 1, 1],
              0,
              f === 2 ? 1 : 0
            )
          }
        }
      }
  return { solid: solid.done(), leaf: leaf.done(), plant: plant.done(), water: water.done(), top }
}
function sheet(out: Builder, x: number, y: number, z: number) {
  out.quad(
    [
      [x, y + 0.16, z + 1],
      [x + 1, y + 0.16, z + 1],
      [x + 1, y + 0.16, z],
      [x, y + 0.16, z],
    ],
    [0, 1, 0],
    [1, 1, 1, 1],
    1,
    0
  )
}
/** A single block centred on the origin, for the item in the player's hand. */
export function unit(b: Block): Batch {
  const out = new Builder(),
    t = tables[b]
  if (kinds[b] === 'cross')
    out.quad(
      [
        [-0.5, -0.5, 0],
        [0.5, -0.5, 0],
        [0.5, 0.5, 0],
        [-0.5, 0.5, 0],
      ],
      [0, 0, 1],
      [1, 1, 1, 1],
      t.side,
      0
    )
  else {
    const m = blocks[b].inset || 0
    for (let f = 0; f < 6; f++)
      out.quad(
        faces[f].c.map((v) => [m + v[0] * (1 - m * 2) - 0.5, v[1] - 0.5, m + v[2] * (1 - m * 2) - 0.5]),
        faces[f].n,
        [1, 1, 1, 1],
        f === 2 ? t.top : f === 3 ? t.bottom : t.side,
        0
      )
  }
  return out.done()!
}
