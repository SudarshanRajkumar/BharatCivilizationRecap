// Cartographic colour ramp and multidirectional relief. Grid inputs from grids.py.
import sharp from 'sharp'
import fs from 'node:fs'
const root = process.argv[2] + '/',
  width = 10240,
  height = 8192
const ne = fs.readFileSync(root + 'NE1.raw'),
  hy = fs.readFileSync(root + 'HYP.raw'),
  dem = new Int16Array(fs.readFileSync(root + 'height.raw').buffer)
if (hy.length !== width * height * 3) throw Error('Grid incomplete')
const rgb = Buffer.alloc(width * height * 3)
const clamp = (a, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, a))
const mix = (a, b, t) => a + (b - a) * t
let seed = 42
const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296 - 0.5
for (let y = 0; y < height; y++) {
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (20 + y / 512)) / 64))) * 180) / Math.PI
  for (let x = 0; x < width; x++) {
    const i = y * width + x,
      j = 3 * i,
      rawH = dem[i],
      fade = clamp(Math.min(x - 2058, 8694 - x, y - 1546, 6646 - y) / 430),
      h = rawH * fade,
      lon = 22.5 + (x * 360) / 32768
    const nr = ne[j],
      ng = ne[j + 1],
      nb = ne[j + 2],
      hr = hy[j],
      hg = hy[j + 1],
      hb = hy[j + 2]
    const texture = rand() * 15,
      sea = nb > ng + 12 && nb > nr + 18
    let r, g, b
    if (sea) {
      const dep = clamp((hr - 70) / 125),
        shelf = h < 0 ? mix(dep * dep, Math.exp(rawH / 700), fade) : dep * dep
      const t = clamp(0.46 * dep + 0.54 * shelf),
        q = texture * 0.4 + (hg - hr - 45) * 0.2
      r = 10 + 17 * t + q
      g = 32 + 88 * t + q
      b = 52 + 85 * t + q
    } else {
      const arid = clamp((nr - ng + 2) / 13) * clamp((nr - 162) / 50)
      const forest = clamp(0.14 + (ng - nr + 4) / 24 + 0.16 * clamp((213 - ng) / 40))
      const grass = clamp(1 - forest - arid)
      const low = clamp((h - 50) / 900)
      const desert = clamp(arid * 1.09 + Math.exp(-((lon - 70) ** 2 / 24 + (lat - 27) ** 2 / 16)) * 0.7)
      const raw = (nr + ng + nb) / 3
      const peaks = clamp((h - 1900) / 2000)
      const snow =
        clamp(Math.max((nb - 184) / 58, (h - 4550) / 1450)) *
        clamp((h - 2200) / 1500 + 0.7 * clamp((nb - 211) / 30))
      r = mix(46, 150, 1 - forest) + low * 14
      g = mix(95, 165, 1 - forest) - low * 18
      b = mix(67, 80, 1 - forest) + low * 3
      r = mix(r, 222, desert)
      g = mix(g, 178, desert)
      b = mix(b, 106, desert)
      r = mix(r, 150, peaks)
      g = mix(g, 132, peaks)
      b = mix(b, 110, peaks)
      r = mix(r, 240, snow)
      g = mix(g, 241, snow)
      b = mix(b, 234, snow)
      const d1 = dem[i + 1] - dem[i - 1] + dem[i + width] - dem[i - width]
      const d2 = dem[i + 3] - dem[i - 3] + dem[i + width * 3] - dem[i - width * 3]
      const d3 = dem[i + 10] - dem[i - 10] + dem[i + width * 10] - dem[i - width * 10]
      const relief = h > 2 ? fade * Math.tanh((d1 * 0.63 + d2 * 0.29 + d3 * 0.13) / (120 + h * 0.07)) : 0
      const q =
        texture +
        relief * 56 +
        clamp((raw - 217 + forest * 38) * 0.68, -36, 12) +
        clamp((hg - 170) * 0.32, -25, 14)
      r += q * 1.18
      g += q
      b += q * 0.74
    }
    rgb[j] = clamp(r, 0, 255)
    rgb[j + 1] = clamp(g, 0, 255)
    rgb[j + 2] = clamp(b, 0, 255)
  }
}
const raw = { width, height, channels: 3 }
await sharp(rgb, { raw })
  .resize(1600)
  .png()
  .toFile(root + 'proof.png')
for (const z of [4, 5, 6]) {
  const scale = 2 ** (6 - z),
    tile = 512 * scale
  let dir = 'public/terrain/' + z
  for (let X = 0; X < width / tile; X++) {
    const x = X + 36 / scale
    fs.mkdirSync(dir + '/' + x, { recursive: true })
    for (let Y = 0; Y < height / tile; Y++) {
      const y = Y + 20 / scale
      await sharp(rgb, { raw })
        .extract({ left: X * tile, top: Y * tile, width: tile, height: tile })
        .resize(512)
        .webp({ quality: z == 6 ? 82 : 92 })
        .toFile(dir + '/' + x + '/' + y + '.webp')
    }
  }
  console.log('Zoom', z)
}
