import fs from 'node:fs'
import sharp from 'sharp'
for (const [layer, depth] of [
  ['terrain', 4],
  ['hills', 9],
]) {
  for (let z = depth; z > depth - 2; z--) {
    const path = 'public/' + layer + '/' + z
    const groups = new Map()
    for (const x of fs.readdirSync(path))
      for (const file of fs.readdirSync(path + '/' + x)) {
        const y = parseInt(file, 10)
        const dir = 'public/' + layer + '/' + (z - 1) + '/' + (x >> 1)
        fs.mkdirSync(dir, { recursive: true })
        const key = dir + '/' + (y >> 1) + '.webp'
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push({
          input: await sharp(path + '/' + x + '/' + file)
            .resize(256)
            .png()
            .toBuffer(),
          left: (x % 2) * 256,
          top: (y % 2) * 256,
        })
      }
    for (const [file, items] of groups)
      await sharp({ create: { width: 512, height: 512, channels: 4, background: '#112d4400' } })
        .composite(items)
        .webp({ quality: 93 })
        .toFile(file)
  }
}
