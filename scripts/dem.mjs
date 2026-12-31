import fs from 'node:fs'
import sharp from 'sharp'
const dem = new Int16Array(fs.readFileSync(process.argv[2] + '/height.raw').buffer)
for (let z = 4; z <= 6; z++) {
  const k = 2 ** (6 - z)
  for (let x = Math.floor(40 / k); x < Math.ceil(53 / k); x++) {
    const path = 'public/dem/' + z + '/' + x
    fs.mkdirSync(path, { recursive: true })
    for (let y = Math.floor(23 / k); y < Math.ceil(33 / k); y++) {
      const rgb = Buffer.alloc(256 * 256 * 3)
      for (let i = 0; i < 65536; i++) {
        const h =
          32768 +
          Math.max(
            0,
            dem[
              ((y * 256 + Math.floor(i / 256)) * 2 * k - 20 * 512) * 10240 +
                (x * 256 + (i % 256)) * 2 * k -
                36 * 512
            ]
          )
        rgb[i * 3] = h >> 8
        rgb[i * 3 + 1] = h & 255
      }
      await sharp(rgb, { raw: { width: 256, height: 256, channels: 3 } })
        .png()
        .toFile(path + '/' + y + '.png')
    }
  }
}
