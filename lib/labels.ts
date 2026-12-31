import { inView } from './spatial'
import { useAtlas } from './store'
import {
  themeEntries,
  cityEntry,
  era,
  battleEntries,
  periodEntries,
  siteEntries,
  stateEntries,
  type Pos,
  type Entry,
} from './atlas'
export type XY = { x: number; y: number }
type Projection = {
  project: (p: Pos) => XY
  getZoom: () => number
  getBounds?: () => { toArray: () => [Pos, Pos] }
}
export type Hit = XY & { w: number; h: number; e: Entry }
const regions: [string, number, number, number, number][] = [
  ['PAKISTAN', 68.3, 29, 0, 16],
  ['CHINA', 93, 34.9, 0, 18],
  ['NEPAL', 84.1, 28.35, 0.26, 12],
  ['BHUTAN', 90.5, 27.6, 0, 11],
  ['BANGLADESH', 90.5, 23.65, 0.12, 10],
  ['MYANMAR', 97.7, 20, 0.04, 14],
  ['SRI LANKA', 80.8, 7.2, 0, 11],
  ['AFGHANISTAN', 64.5, 34.7, 0, 14],
  ['IRAN', 55.5, 30, 0, 15],
  ['THAILAND', 101, 15, 0.1, 14],
  ['Arabian Sea', 67.8, 15.2, -0.18, 21],
  ['Bay of Bengal', 88.1, 15.2, 0.14, 21],
  ['Indian Ocean', 77, 1.9, 0, 24],
  ['H I M A L A Y A S', 83.9, 30.65, 0.29, 14],
  ['Thar Desert', 71.6, 26.9, -0.44, 14],
  ['Deccan Plateau', 77.2, 16.3, 0.12, 15],
  ['Western Ghats', 74.5, 14.1, 1.26, 14],
  ['Eastern Ghats', 82, 17.8, -0.65, 14],
  ['Gangetic Plain', 82.7, 27.1, 0.22, 15],
  ['Lakshadweep', 72, 10.9, -0.18, 12],
  ['Andaman Islands', 93.8, 12.4, 1.29, 12],
  ['Nicobar Islands', 94.5, 7.7, 1.15, 12],
]
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, n = 5) {
  c.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2,
      d = i % 2 ? r * 0.45 : r
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  c.closePath()
  c.fill()
}
export function paintLabels(canvas: HTMLCanvasElement, map: Projection): Hit[] {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio || 1, 2),
    ctx = canvas.getContext('2d')!
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = w * d
    canvas.height = h * d
  }
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const { layers: l, year, warRange, places, game, selected, waterways } = useAtlas.getState(),
    z = map.getZoom(),
    mobile = w < 680
  const hits: Hit[] = [],
    boxes: number[][] = []
  const visible = (x: number, y: number) => x >= -10 && x <= w + 10 && y >= -5 && y <= h + 5
  const fits = (a: number, b: number, x: number, y: number) =>
    !boxes.some(([u, v, s, t]) => x >= u && a <= s && y >= v && b <= t)
  const dot = (x: number, y: number, r: number, fill: string, stroke: string, line = 1.5) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fillStyle = fill
    ctx.fill()
    if (line) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = line
      ctx.stroke()
    }
  }
  function pin(
    e: Entry,
    style: 'city' | 'state' | 'event' | 'site' | 'dynasty' | 'town' | 'river',
    alpha = 1,
    picked = false
  ) {
    const { x, y } = map.project(e.pos)
    if (!visible(x, y)) return
    const city = style === 'city',
      capital = city && e.name === 'New Delhi',
      special = style === 'site' || style === 'event' || style === 'town' || style === 'dynasty',
      state = style === 'state',
      water = style === 'river'
    if (!picked && hits.some((r) => Math.abs(r.x + r.w / 2 - x) < 7 && Math.abs(r.y + r.h / 2 - y) < 7))
      return
    const r = special
      ? 11
      : capital
        ? 10
        : picked
          ? 7
          : city
            ? e.type === 'city' && e.place[5] > 6
              ? 2.7
              : 4
            : 0
    const size = capital
      ? mobile
        ? 14
        : 17
      : state || water
        ? 12
        : special
          ? 14
          : mobile
            ? 12
            : z > 6
              ? 14
              : 14
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = state
      ? '600 12px Cinzel,serif'
      : water
        ? 'italic 500 13px Lora,serif'
        : (city && !capital ? '600 ' : '700 ') + size + 'px "Source Sans 3 Variable",Arial,sans-serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.lineJoin = 'round'
    const label = state ? e.name.toUpperCase() : e.name
    if (state) ctx.letterSpacing = '1.4px'
    const len = ctx.measureText(label).width
    const left =
      city && ['Mumbai', 'Ahmedabad', 'Jaipur', 'Bengaluru', 'Kochi', 'Panaji', 'Srinagar'].includes(label)
    const options =
      state || water
        ? [[-len / 2, 0]]
        : [
            [r + 4, 0],
            [-len - r - 4, 0],
            [-len / 2, -r - 10],
            [-len / 2, r + 10],
          ]

    if (left) options.unshift(options.splice(1, 1)[0])
    const candidate = options.find(
      ([dx, dy]) =>
        x + dx > 2 &&
        x + dx + len < w - 2 &&
        fits(
          Math.min(x - r, x + dx) - 3,
          Math.min(y - r, y + dy - 9) - 2,
          Math.max(x + r, x + dx + len) + 3,
          Math.max(y + r, y + dy + 9) + 2
        )
    )
    const show = !!candidate || picked || capital
    const [dx, dy] = candidate || options[0]
    const a = show ? Math.min(x - r, x + dx) : x - r,
      b = show ? Math.min(y - r, y + dy - 8) : y - r,
      u = show ? Math.max(x + r, x + dx + len) : x + r,
      v = show ? Math.max(y + r, y + dy + 8) : y + r
    if (!show && (!special || !fits(a, b, u, v))) {
      ctx.restore()
      return
    }
    if (!picked && !fits(x - r, y - r, x + r, y + r) && !capital) {
      ctx.restore()
      return
    }
    boxes.push([a - 3, b - 3, u + 3, v + 3])
    hits.push({ x: a - 4, y: b - 4, w: u - a + 8, h: v - b + 8, e })
    ctx.shadowColor = 'rgba(4,10,16,.7)'
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 1
    if (picked) {
      dot(x, y, r + 6, '#ffc45840', '#ffe3a1', 1.5)
    }
    if (capital || special) {
      const color =
        style === 'event'
          ? '#902f22'
          : style === 'site'
            ? '#116051'
            : style === 'town'
              ? '#214d75'
              : '#19232b'
      dot(x, y, r + 1, color, '#3a2a16', 1)
      dot(x, y, r, color, '#ffdc8a', 1.6)
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
      ctx.fillStyle = '#ffdf92'
      if (style === 'event' || style === 'site' || style === 'dynasty') {
        ctx.textAlign = 'center'
        ctx.font = 'bold 15px "Segoe UI Symbol",serif'
        ctx.fillText(
          style === 'event'
            ? e.type === 'battle' && e.battle.kind === 'context'
              ? '◇'
              : e.type === 'battle' && e.battle.kind === 'tradition'
                ? '?'
                : '⚔'
            : style === 'site'
              ? '◆'
              : '♜',
          x,
          y + 0.8
        )
        ctx.textAlign = 'left'
        ctx.font = '700 ' + size + 'px "Source Sans 3 Variable",Arial,sans-serif'
      } else star(ctx, x, y, r * 0.73)
    } else if (city) {
      dot(x, y, r + 1, '#20262b', '#282317', 1)
      dot(x, y, r - 0.5, '#fff6d8', '#c59947', 1)
    }
    if (show) {
      ctx.shadowColor = '#0c1419'
      ctx.shadowBlur = 3
      ctx.shadowOffsetY = 1
      ctx.strokeStyle = state ? '#fcf2b988' : water ? '#f6ebbfbd' : 'rgba(13,24,27,.88)'
      ctx.lineWidth = state || water ? 2.2 : 3
      ctx.fillStyle = state
        ? '#252c24'
        : water
          ? '#0e5266'
          : capital || picked || special
            ? '#ffe09a'
            : '#fff9e7'
      if (state || water) ctx.shadowBlur = ctx.shadowOffsetY = 0
      ctx.strokeText(label, x + dx, y + dy + 0.5)
      ctx.fillText(label, x + dx, y + dy + 0.5)
    }
    ctx.restore()
  }
  if (selected)
    pin(
      selected,
      selected.type === 'battle'
        ? 'event'
        : selected.type === 'history'
          ? 'dynasty'
          : selected.type === 'heritage' || selected.type === 'theme'
            ? 'site'
            : selected.type === 'state' || selected.type === 'territory'
              ? 'state'
              : selected.type === 'river'
                ? 'river'
                : 'city',
      1,
      true
    )
  if (game)
    for (const t of game.towns) {
      const city = places.find((p) => p[0] === t.name && p[1] === t.pos[0])
      if (city) pin(cityEntry(city), 'town')
    }
  if (l.wars && !game)
    for (const e of [...battleEntries].sort(
      (a, b) =>
        Number(b.type === 'battle' && b.battle.year === year) -
        Number(a.type === 'battle' && a.battle.year === year)
    ))
      if (
        e.type === 'battle' &&
        (warRange === 'All eras' || era(e.battle.year) === warRange) &&
        e.name !== selected?.name
      )
        pin(e, 'event', (l.wars / 100) * (e.battle.year === year || year === 2026 ? 1 : 0.68))
  if (l.sites && !game)
    for (const e of siteEntries) if (e.name !== selected?.name) pin(e, 'site', l.sites / 100)
  if (!game)
    for (const e of themeEntries)
      if (e.type === 'theme' && l[e.point.layer] && e.name !== selected?.name)
        pin(e, 'site', l[e.point.layer] / 100)
  if (l.dynasties && !game)
    for (const e of periodEntries)
      if (e.type === 'history' && year >= e.period.start && year <= e.period.end) {
        if (e.name !== selected?.name) pin(e, 'dynasty', l.dynasties / 100)
        if (z >= 5 || selected?.name === e.name)
          for (const a of e.period.anchors || []) pin({ ...e, ...a }, 'dynasty', l.dynasties / 100)
      }
  if (l.cities)
    for (const p of inView(places, map.getBounds?.().toArray())) {
      if (
        (p[5] > z + 0.07 &&
          !(z > 3.52 && ['Varanasi', 'Bhopal', 'Nagpur', 'Bhubaneswar', 'Leh'].includes(p[0]))) ||
        (p[4] === 1255635 && z < 7) ||
        (p[4] === 1258967 && z < 7) ||
        p[0] === selected?.name
      )
        continue
      pin(cityEntry(p), 'city', l.cities / 100)
    }
  if (l.borders && z >= 5.05) for (const e of stateEntries) pin(e, 'state', (0.85 * l.borders) / 100)
  if (l.water && z > 5.35) for (const e of waterways) pin(e, 'river', l.water / 100)
  for (let i = 0; i < regions.length; i++) {
    const [name, lng, lat, rotation, size] = regions[i],
      sea = i >= 10 && i <= 12,
      physical = i >= 13
    if (
      (!sea && !physical && (!l.borders || z > 6)) ||
      (physical && (!l.terrain || (i > 13 && z < 4.55) || z > 7))
    )
      continue
    const { x, y } = map.project([lng, lat])
    if (!visible(x, y) || (!mobile && ((x < 200 && y < 260) || (x < 320 && y > h - 400)))) continue
    ctx.save()
    ctx.font =
      (sea || (physical && i !== 13) ? 'italic 500 ' : '600 ') +
      (mobile ? size * 0.8 : size) +
      'px ' +
      (sea || (physical && i !== 13) ? 'Lora' : 'Cinzel') +
      ',serif'
    ctx.letterSpacing = sea ? '3px' : physical ? '1px' : size >= 14 ? '4px' : '1px'
    const len = ctx.measureText(name).width / 2
    if (fits(x - len, y - 13, x + len, y + 13)) {
      ctx.translate(x, y)
      ctx.rotate(rotation)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = '#101921'
      ctx.shadowBlur = 4
      ctx.fillStyle = sea ? '#c7e6e5cc' : physical ? '#fff1c4ce' : '#fff2d6bd'
      ctx.fillText(name, 0, 0)
    }
    ctx.restore()
  }
  return hits
}
