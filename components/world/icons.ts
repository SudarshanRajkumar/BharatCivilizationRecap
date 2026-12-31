import { blocks, textures } from '../../lib/world/blocks'
import { itemBlock, type Item } from '../../lib/world/rules'
import { shapes, type Profile } from '../../lib/world/places'
import { paint, size } from './textures'
// Item icons are drawn from the same block art as the world, plus a few hand-placed pixel glyphs.
const ink: Record<string, string> = {
  w: '#8a6540',
  W: '#b58a58',
  s: '#8d9296',
  S: '#c3c8ca',
  g: '#7fa04e',
  G: '#a5c468',
  y: '#e6c45e',
  Y: '#f4e09a',
  r: '#b5483a',
  k: '#3a2a20',
  t: '#d2b071',
  T: '#b18a4c',
  c: '#c48a4a',
  p: '#f0ead6',
}
const glyphs: Partial<Record<Item, string[]>> = {
  hoe: [
    '..........ss',
    '.....sssssSs',
    '....sSSSWs..',
    '....sS.Ww...',
    '......Ww....',
    '.....Ww.....',
    '....Ww......',
    '...Ww.......',
    '..Ww........',
    '.Ww.........',
    'Ww..........',
    'w...........',
  ],
  axe: [
    '......ss....',
    '.....sSSs...',
    '....sSSSWs..',
    '....sSSWwSs.',
    '.....sWwSSs.',
    '.....Ww.ss..',
    '....Ww......',
    '...Ww.......',
    '..Ww........',
    '.Ww.........',
    'Ww..........',
    'w...........',
  ],
  pick: [
    '...ssssss...',
    '..sSSSSSSs..',
    '.......WSSs.',
    '......WwsSs.',
    '.....Ww..sS.',
    '....Ww...sSs',
    '...Ww.....Ss',
    '..Ww......s.',
    '.Ww.........',
    'Ww..........',
    'w...........',
    '............',
  ],
  fibre: [
    '...G....G...',
    '..g.G..G.g..',
    '..g.G.G..g..',
    '...gGgG.g...',
    '...gGgGg....',
    '....gGg.....',
    '....gGg.....',
    '....kkk.....',
    '....gGg.....',
    '...gGgGg....',
    '..g.g.g.g...',
    '............',
  ],
  rice: [
    '....yY..Yy..',
    '...yY.yY.yY.',
    '...Yy.Yy.y..',
    '..yY.yY.g...',
    '...g.Yy.g...',
    '...g..g.g...',
    '....g.g.g...',
    '....g.gg....',
    '.....ggg....',
    '.....gg.....',
    '.....gg.....',
    '.....g......',
  ],
  millet: [
    '.....cc.....',
    '....cYcc....',
    '....ccYc....',
    '....cYcc....',
    '....ccYc....',
    '....cYcc....',
    '.....cc..g..',
    '.....g..g...',
    '..g..g.g....',
    '...g.gg.....',
    '....gg......',
    '.....g......',
  ],
  meal: [
    '............',
    '....p..p....',
    '...p..p.....',
    '....p..p....',
    '............',
    '...pppppp...',
    '..pppppppp..',
    '.kTTTTTTTTk.',
    '.kWWWWWWWWk.',
    '..kWWWWWWk..',
    '...kkkkkk...',
    '............',
  ],
  shelterKit: [
    '.....tt.....',
    '....tTTt....',
    '...tTTTTt...',
    '..tTTTTTTt..',
    '.tTTTTTTTTt.',
    'tTTTTTTTTTTt',
    '..W......W..',
    '..W.kkkk.W..',
    '..W.k..k.W..',
    '..W.k..k.W..',
    '..wwwwwwww..',
    '............',
  ],
}
const cache = new Map<string, string>()
let art: { key: Profile; tiles: HTMLCanvasElement[] } | undefined
function tiles(profile: Profile) {
  if (art?.key === profile) return art.tiles
  const data = paint(shapes[profile], 'normal')
  const list = textures.map((_, layer) => {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')!,
      im = ctx.createImageData(size, size)
    for (let y = 0; y < size; y++)
      im.data.set(
        data.subarray((layer * size + size - 1 - y) * size * 4, (layer * size + size - y) * size * 4),
        y * size * 4
      )
    ctx.putImageData(im, 0, 0)
    return c
  })
  art = { key: profile, tiles: list }
  return list
}
export function icon(item: Item, profile: Profile): string {
  const key = profile + item
  let url = cache.get(key)
  if (url) return url
  const c = document.createElement('canvas')
  c.width = c.height = 72
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const g = glyphs[item],
    b = itemBlock(item)
  if (g)
    g.forEach((row, y) =>
      [...row].forEach((k, x) => {
        if (k === '.') return
        ctx.fillStyle = ink[k]
        ctx.fillRect(6 + x * 5, 6 + y * 5, 5, 5)
      })
    )
  else if (b) {
    const t = tiles(profile),
      [top, side] = blocks[b].tex.map((n) => t[textures.indexOf(n)]),
      w = blocks[b].inset ? 0.62 : 1
    // Three skewed faces make an isometric block: x and y columns of each transform are its edges.
    const s = (30 / size) * w,
      ox = 36,
      oy = 8 + (1 - w) * 12
    ctx.setTransform(s, s * 0.5, -s, s * 0.5, ox, oy)
    ctx.drawImage(top, 0, 0)
    const e = 30 * w
    ctx.setTransform(s, s * 0.5, 0, 33 / size, ox - e, oy + e * 0.5)
    ctx.drawImage(side, 0, 0)
    ctx.fillStyle = '#0003'
    ctx.fillRect(0, 0, size, size)
    ctx.setTransform(s, -s * 0.5, 0, 33 / size, ox, oy + e)
    ctx.drawImage(side, 0, 0)
    ctx.fillStyle = '#0006'
    ctx.fillRect(0, 0, size, size)
  }
  url = c.toDataURL()
  cache.set(key, url)
  return url
}
