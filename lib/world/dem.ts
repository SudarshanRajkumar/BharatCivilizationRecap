import type { Pos } from '../atlas'
import { base } from '../base'
// Local Terrarium tiles, 256 px. Only zoom 4 to 6 ship with the atlas, so one pixel is about 2 km.
// They guide the skyline and hill size. They never set walkable detail, and nothing is exaggerated here.
export const demZoom = 6
const range = { x0: 40, x1: 53, y0: 23, y1: 33 }
export type Terrain = {
  source: 'terrarium-z6' | 'fallback'
  elevation: number
  relief: number
  sea: number
  /** Skyline slope for 48 bearings in three distance bands, clockwise from north. */
  horizon: number[]
}
export const bearings = 48
const bands = [
  [4, 14],
  [15, 36],
  [38, 84],
] as const
export function tilePixel([lon, lat]: Pos) {
  const n = 2 ** demZoom * 256
  return {
    x: ((lon + 180) / 360) * n,
    y: ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n,
    km: (40075 * Math.cos((lat * Math.PI) / 180)) / n,
  }
}
export type Sampler = (px: number, py: number) => number | undefined
export function survey(pos: Pos, sample: Sampler): Terrain | undefined {
  const { x, y, km } = tilePixel(pos)
  const here = sample(Math.floor(x), Math.floor(y))
  if (here === undefined) return
  const near: number[] = []
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const h = sample(Math.floor(x) + i, Math.floor(y) + j)
      if (h !== undefined) near.push(h)
    }
  near.sort((a, b) => a - b)
  const low = near[Math.floor(near.length * 0.2)],
    high = near[Math.floor(near.length * 0.92)]
  const horizon: number[] = []
  for (const [from, to] of bands)
    for (let i = 0; i < bearings; i++) {
      const a = (i / bearings) * Math.PI * 2
      let best = 0
      for (let d = from; d <= to; d += from < 10 ? 1.5 : 4) {
        const h = sample(Math.floor(x + (Math.sin(a) * d) / km), Math.floor(y - (Math.cos(a) * d) / km))
        if (h !== undefined) best = Math.max(best, (h - low) / (d * 1000))
      }
      horizon.push(Math.round(best * 10000) / 10000)
    }
  return {
    source: 'terrarium-z6',
    elevation: Math.round(here),
    relief: Math.round(high - low),
    sea: Math.round((near.filter((h) => h <= 0).length / near.length) * 100) / 100,
    horizon,
  }
}
/** Stand-in values for a place without usable tiles. */
export const fallbackTerrain = (relief = 420, elevation = 780): Terrain => ({
  source: 'fallback',
  elevation,
  relief,
  sea: 0,
  horizon: Array.from({ length: bearings * 3 }, (_, i) => {
    const a = ((i % bearings) / bearings) * Math.PI * 2,
      band = Math.floor(i / bearings)
    const k = 0.5 + 0.3 * Math.sin(a * 3 + band * 1.7) + 0.2 * Math.sin(a * 7 + band)
    return Math.round((relief / 9000) * (1 - band * 0.18) * k * 10000) / 10000
  }),
})
/** Decodes the few tiles around a place. Missing or broken tiles return undefined samples. */
export async function readTerrain(pos: Pos, timeout = 6000): Promise<Terrain> {
  try {
    const { x, y, km } = tilePixel(pos),
      r = 86 / km
    const tiles = new Map<string, ImageData>(),
      jobs: Promise<void>[] = []
    const stop = AbortSignal.timeout(timeout)
    for (let tx = Math.floor((x - r) / 256); tx <= Math.floor((x + r) / 256); tx++)
      for (let ty = Math.floor((y - r) / 256); ty <= Math.floor((y + r) / 256); ty++) {
        if (tx < range.x0 || tx >= range.x1 || ty < range.y0 || ty >= range.y1) continue
        jobs.push(
          (async () => {
            const res = await fetch(base + '/dem/' + demZoom + '/' + tx + '/' + ty + '.png', { signal: stop })
            if (!res.ok) return
            const im = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none' })
            const c = document.createElement('canvas')
            c.width = c.height = 256
            const ctx = c.getContext('2d', { willReadFrequently: true })!
            ctx.drawImage(im, 0, 0)
            im.close()
            tiles.set(tx + '/' + ty, ctx.getImageData(0, 0, 256, 256))
          })().catch(() => {})
        )
      }
    await Promise.all(jobs)
    const found = survey(pos, (px, py) => {
      const t = tiles.get(Math.floor(px / 256) + '/' + Math.floor(py / 256))
      if (!t) return
      const i = ((py & 255) * 256 + (px & 255)) * 4
      return t.data[i] * 256 + t.data[i + 1] - 32768
    })
    return found || fallbackTerrain()
  } catch {
    return fallbackTerrain()
  }
}
