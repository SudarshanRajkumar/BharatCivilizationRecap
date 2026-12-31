// Smaller tiles serve the hill ranges and valleys around Imphal and Kohima.
import sharp from 'sharp'
import fs from 'node:fs'
const width = 4096,
  height = 3584
const grid = new Int16Array(width * height),
  rgb = Buffer.alloc(width * height * 4)
for (let y = 432; y < 446; y++)
  for (let x = 770; x < 786; x++) {
    const pixels = await sharp(process.argv[2] + '/dem/10-' + x + '-' + y + '.png')
      .removeAlpha()
      .raw()
      .toBuffer()
    for (let p = 0; p < 65536; p++)
      grid[((y - 432) * 256 + (p >> 8)) * width + (x - 770) * 256 + (p % 256)] =
        pixels[p * 3] * 256 + pixels[p * 3 + 1] - 32768
  }
const cap = (n, max = 1) => Math.max(0, Math.min(max, n))
let seed = 11
for (let y = 0; y < height; y++)
  for (let x = 0; x < width; x++) {
    const i = y * width + x,
      h = grid[i]
    const delta = (n) => grid[i + n] - grid[i - n] + grid[i + n * width] - grid[i - n * width]
    const slope = delta(1) * 0.68 + delta(3) * 0.23 + delta(8) * 0.13
    const q = Math.tanh(slope / 160) * 70 + (((seed = Math.imul(seed, 16807) >>> 0) % 100) - 50) * 0.19
    const valley = cap(1 - (h - 720) / 360),
      hill = cap((h - 1200) / 1800)
    rgb[i * 4] = cap(50 + valley * 88 + hill * 75 + q * 1.12, 255)
    rgb[i * 4 + 1] = cap(102 + valley * 52 + hill * 20 + q, 255)
    rgb[i * 4 + 2] = cap(68 + valley * 15 + hill * 29 + q * 0.76, 255)
    rgb[i * 4 + 3] = cap(Math.min(x, y, width - x, height - y) / 440) * 255
  }
for (let x = 0; x < 8; x++)
  for (let y = 0; y < 7; y++) {
    const folder = 'public/hills/9/' + (385 + x)
    fs.mkdirSync(folder, { recursive: true })
    await sharp(rgb, { raw: { width, height, channels: 4 } })
      .extract({ left: x * 512, top: y * 512, width: 512, height: 512 })
      .webp({ quality: 80 })
      .toFile(folder + '/' + (216 + y) + '.webp')
  }
