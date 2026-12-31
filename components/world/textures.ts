import { textures, type Texture } from '../../lib/world/blocks'
import { rand } from '../../lib/world/noise'
import type { Shape } from '../../lib/world/places'
// Original 16 px block art, painted in code. No image files are used.
export const size = 16
type RGB = [number, number, number]
type Pixel = [number, number, number, number?]
const mul = (c: readonly number[], k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]
const mix = (a: readonly number[], b: readonly number[], t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const clear: Pixel = [0, 0, 0, 0]
export function paint(shape: Shape, season: 'dry' | 'wet' | 'normal') {
  const straw: RGB = [178, 160, 92]
  let grass = mul(shape.grass, 180),
    leaf = mul(shape.leaf, 168)
  if (season === 'dry') {
    grass = mix(grass, straw, 0.45)
    leaf = mix(leaf, straw, 0.22)
  } else if (season === 'wet') {
    grass = mix(grass, [72, 132, 66], 0.35)
    leaf = mix(leaf, [52, 112, 58], 0.3)
  }
  const soil: RGB = [150, 114, 80],
    timber: RGB = [174, 130, 82]
  /** x runs right, y runs down. n is per-pixel noise, k selects an independent stream. */
  const art: Record<
    Texture,
    (x: number, y: number, n: number, k: (salt: number, sx?: number, sy?: number) => number) => Pixel
  > = {
    grassTop: (x, y, n, k) => mul(grass, 0.88 + n * 0.2 + (k(1, 3, 3) > 0.7 ? 0.08 : 0)),
    grassSide: (x, y, n, k) =>
      y < 4 + k(2, 1, 99) * 5 ? mul(grass, 0.8 + n * 0.2) : mul(soil, 0.86 + n * 0.22),
    soil: (x, y, n, k) => mul(soil, 0.84 + n * 0.24 + (k(3, 4, 4) > 0.82 ? 0.12 : 0)),
    stone: (x, y, n, k) =>
      mul([156, 157, 150], 0.84 + k(4, 5, 3) * 0.2 + n * 0.09 - ((x * 3 + y * 5) % 23 === 0 ? 0.16 : 0)),
    path: (x, y, n, k) => mul([178, 146, 102], 0.88 + n * 0.15 + (k(5, 3, 3) > 0.86 ? -0.14 : 0)),
    clay: (x, y, n, k) => mul([154, 130, 112], 0.9 + n * 0.1 + k(6, 8, 3) * 0.08),
    sand: (x, y, n) => mul([216, 194, 146], 0.93 + n * 0.1 + Math.sin((x + y * 2.2) * 0.8) * 0.02),
    log: (x, y, n, k) => mul([112, 84, 58], 0.74 + k(7, 1, 7) * 0.4 + n * 0.1),
    logTop: (x, y, n) => {
      const r = Math.hypot(x - 7.5, y - 7.5)
      return r > 7
        ? mul([112, 84, 58], 0.85 + n * 0.15)
        : mul([186, 148, 98], 0.86 + (Math.floor(r) % 2) * 0.13 + n * 0.05)
    },
    leaves: (x, y, n, k) => (k(8, 2, 2) < 0.24 ? clear : mul(leaf, 0.68 + k(9, 2, 2) * 0.42 + n * 0.14)),
    bamboo: (x, y, n) =>
      mul(
        y % 8 === 0 ? [118, 128, 62] : [158, 172, 84],
        0.72 + Math.sin((x / 15) * Math.PI) * 0.34 + n * 0.06
      ),
    bambooTop: (x, y, n) => mul([190, 190, 120], Math.hypot(x - 7.5, y - 7.5) < 4 ? 0.62 : 0.95 + n * 0.06),
    bambooLeaf: (x, y, n, k) =>
      k(10, 1, 4) < 0.42 ? clear : mul([134, 164, 74], 0.74 + k(11, 1, 5) * 0.4 + n * 0.08),
    plank: (x, y, n, k) =>
      mul(
        timber,
        y % 4 === 3 ? 0.66 : 0.88 + k(12, 16, 4) * 0.18 + n * 0.07 - ((x + (y >> 2) * 5) % 16 === 0 ? 0.2 : 0)
      ),
    thatch: (x, y, n, k) =>
      mul([196, 164, 96], 0.72 + k(13, 1, 3) * 0.34 + n * 0.08 - (y % 6 === 5 ? 0.16 : 0)),
    mud: (x, y, n, k) => mul([98, 80, 64], 0.88 + k(14, 5, 5) * 0.18 + n * 0.06),
    riceTall: (x, y, n, k) => blade(x, y, k, 13, [120, 168, 62], [206, 190, 92], 0.6),
    tilled: (x, y, n) => mul(y % 5 < 2 ? [82, 58, 40] : [116, 80, 54], 0.9 + n * 0.18),
    crop1: (x, y, n, k) => blade(x, y, k, 5, [104, 170, 66], [150, 200, 90], 0.62),
    crop2: (x, y, n, k) => blade(x, y, k, 11, [92, 154, 58], [140, 186, 76], 0.55),
    crop3: (x, y, n, k) => blade(x, y, k, 14, [160, 160, 70], [232, 196, 92], 0.5, 6),
    tallgrass: (x, y, n, k) => blade(x, y, k, 10, mul(grass, 0.78), mul(grass, 1.08), 0.62),
    reed: (x, y, n, k) => blade(x, y, k, 15, [128, 150, 82], [176, 134, 86], 0.62, 3),
    flower: (x, y, n, k) => {
      const heads: [number, number, RGB][] = [
        [4, 5, [226, 122, 138]],
        [10, 3, [238, 188, 92]],
        [8, 8, [236, 232, 214]],
      ]
      for (const [a, b, c] of heads) {
        const d = Math.abs(x - a) + Math.abs(y - b)
        if (d < 2) return d ? c : [246, 214, 120]
        if (x === a && y > b) return mul(grass, 0.8)
      }
      return blade(x, y, k, 4, mul(grass, 0.8), grass, 0.75)
    },
    cobble: (x, y, n, k) => {
      const row = y >> 2,
        sx = (x + (row % 2) * 3) % 6
      return y % 4 === 3 || sx === 5
        ? mul([92, 90, 84], 0.9 + n * 0.12)
        : mul([152, 148, 138], 0.78 + rand(5, (x + (row % 2) * 3) / 6, row, 15) * 0.32 + n * 0.08)
    },
    brick: (x, y, n) => {
      const row = y >> 2
      return y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7
        ? mul([196, 180, 158], 0.86 + n * 0.1)
        : mul([172, 86, 60], 0.82 + rand(6, (x + (row % 2) * 4) >> 3, row, 16) * 0.28 + n * 0.08)
    },
    lantern: (x, y, n) =>
      x % 5 === 0 || y % 7 === 0 || y === 15 ? [104, 66, 38] : mul([255, 206, 116], 0.9 + n * 0.12),
    paving: (x, y, n, k) =>
      x % 8 === 7 || (y + (x >> 3) * 4) % 8 === 7
        ? mul([122, 116, 104], 0.85)
        : mul([176, 168, 150], 0.88 + k(17, 8, 8) * 0.14 + n * 0.06),
    post: (x, y, n, k) =>
      y > 6 && y < 10
        ? mul((x + y) % 4 < 2 ? [186, 84, 52] : [226, 184, 108], 0.94 + n * 0.06)
        : mul([132, 92, 58], 0.78 + k(18, 1, 8) * 0.3 + n * 0.06),
    pine: (x, y, n, k) => mul([118, 78, 58], 0.72 + k(19, 3, 5) * 0.4 + n * 0.1),
    needles: (x, y, n, k) =>
      k(20, 1, 3) < 0.26 ? clear : mul(mix(leaf, [36, 88, 62], 0.6), 0.66 + k(21, 1, 3) * 0.44 + n * 0.1),
    frond: (x, y, n, k) =>
      (x + y) % 4 === 3 && k(22) > 0.25 ? clear : mul([112, 158, 72], 0.7 + ((x + y) % 4) * 0.12 + n * 0.12),
    laterite: (x, y, n, k) => mul([176, 100, 66], 0.82 + n * 0.2 + (k(23, 4, 4) > 0.8 ? -0.12 : 0)),
    cloth: (x, y, n) => {
      const d = Math.abs((x % 8) - 3.5) + Math.abs((y % 8) - 3.5)
      return mul(d < 1.6 ? [240, 220, 176] : d < 3.2 ? [150, 44, 48] : [186, 62, 54], 0.93 + n * 0.09)
    },
    plaster: (x, y, n) => mul(y > 12 ? [186, 112, 74] : [232, 222, 200], 0.94 + n * 0.07),
    rail: (x, y, n) =>
      x === 3 || x === 12
        ? mul([168, 172, 178], 0.95 + n * 0.08)
        : y % 5 < 2
          ? mul([112, 80, 54], 0.86 + n * 0.16)
          : mul([140, 136, 128], 0.76 + n * 0.32),
    panel: (x, y, n) =>
      x % 5 === 0 || y % 5 === 0 ? [168, 184, 200] : mul([34, 62, 116], 0.9 + n * 0.16 + (15 - y) * 0.02),
    drygrass: (x, y, n, k) =>
      mul(mix(grass, [196, 164, 96], 0.5), 0.87 + n * 0.19 + (k(24, 3, 3) > 0.74 ? 0.07 : 0)),
    drygrassSide: (x, y, n, k) =>
      y < 2 + k(25, 1, 99) * 3
        ? mul(mix(grass, [196, 164, 96], 0.5), 0.84 + n * 0.2)
        : mul([164, 100, 68], 0.86 + n * 0.2),
    offcut: (x, y, n) =>
      (y >> 2) % 2
        ? x % 5 === 4
          ? [92, 68, 46]
          : mul([168, 130, 88], 0.86 + n * 0.18)
        : (x + 2) % 5 === 4
          ? [92, 68, 46]
          : mul([148, 108, 70], 0.86 + n * 0.18),
    snow: (x, y, n) => mul([236, 242, 246], 0.96 + n * 0.05),
    acacia: (x, y, n, k) =>
      k(26, 1, 1) < 0.36 ? clear : mul(mix(leaf, [150, 160, 82], 0.4), 0.72 + k(27, 2, 2) * 0.36 + n * 0.1),
    weave: (x, y, n) =>
      mul(
        ((x >> 2) + (y >> 2)) % 2 ? [198, 172, 108] : [172, 142, 84],
        (x % 4 === 3 || y % 4 === 3 ? 0.74 : 0.95) + n * 0.08
      ),
  }
  const data = new Uint8Array(size * size * 4 * textures.length)
  textures.forEach((name, layer) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const k = (salt: number, sx = 1, sy = 1) => rand(77, Math.floor(x / sx), Math.floor(y / sy), salt)
        const [r, g, b, a = 255] = art[name](x, y, rand(77, x + layer * 31, y, 0), k)
        // Row 0 of a texture is its lower edge.
        const i = (layer * size * size + (size - 1 - y) * size + x) * 4
        // Transparent texels keep a leaf colour so mipmaps do not darken at the edges.
        const base = a ? [r, g, b] : mul(leaf, 0.8)
        for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, Math.round(base[c])))
        data[i + 3] = a
      }
  })
  return data
}
/** Upright blades with an optional coloured tip. */
function blade(
  x: number,
  y: number,
  k: (salt: number, sx?: number, sy?: number) => number,
  tall: number,
  low: RGB,
  high: RGB,
  fill: number,
  tip = 0
): Pixel {
  const h = rand(9, x, 0, tall),
    top = 16 - tall * (0.55 + h * 0.45)
  if (rand(10, x, 1, tall) > fill || y < top) return clear
  const lean = y < top + 3 && h > 0.6 && k(28) > 0.6
  if (lean) return clear
  if (tip && y < top + tip) return mul(high, 0.86 + k(29) * 0.2)
  return mul(mix(high, low, Math.min(1, (y - top) / tall + 0.15)), 0.82 + k(30) * 0.24)
}
