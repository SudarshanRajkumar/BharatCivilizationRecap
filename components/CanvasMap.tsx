'use client'
import { useEffect, useRef, useState } from 'react'
import { Scan, Plus, Minus, LocateFixed } from 'lucide-react'
import { Compass } from './Compass'
import { useAtlas } from '../lib/store'
import { snapshot, stateEntries, population, type Pos, type Entry } from '../lib/atlas'
import { atlasColor } from '../lib/style'
import { base } from '../lib/base'
import { paintLabels, type Hit, type XY } from '../lib/labels'
import type { FeatureCollection, Geometry } from 'geojson'

const merc = ([x, y]: number[]) => ({
  x: (x + 180) / 360,
  y: (1 - Math.asinh(Math.tan((y * Math.PI) / 180)) / Math.PI) / 2,
})
const inverse = ({ x, y }: XY): Pos => [
  x * 360 - 180,
  (Math.atan(Math.sinh(Math.PI * (1 - y * 2))) * 180) / Math.PI,
]
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
type Shape = { path: Path2D; name: string; code: string; group: string; rank: number }
const extent = 32768
function compile(fc: FeatureCollection) {
  return fc.features.map((f) => {
    const path = new Path2D()
    function line(p: number[][], close = false) {
      p.forEach((point, i) => {
        const { x, y } = merc(point)
        if (i) path.lineTo(x * extent, y * extent)
        else path.moveTo(x * extent, y * extent)
      })
      if (close) path.closePath()
    }
    function geometry(g: Geometry) {
      switch (g.type) {
        case 'Polygon':
          g.coordinates.forEach((p) => line(p, true))
          break
        case 'MultiPolygon':
          g.coordinates.forEach((poly) => poly.forEach((p) => line(p, true)))
          break
        case 'LineString':
          line(g.coordinates)
          break
        case 'MultiLineString':
          g.coordinates.forEach((p) => line(p))
          break
        case 'GeometryCollection':
          g.geometries.forEach(geometry)
      }
    }
    geometry(f.geometry)
    return {
      path,
      name: f.properties?.name,
      code: f.properties?.code,
      rank: f.properties?.rank,
      group: f.properties?.group,
    }
  })
}
export default function CanvasMap() {
  const base = useRef<HTMLCanvasElement>(null),
    label = useRef<HTMLCanvasElement>(null),
    tip = useRef<HTMLDivElement>(null),
    path = useRef<SVGPathElement>(null)
  const zoom = useRef<(by: number) => void>(() => {}),
    [message, setMessage] = useState('')
  const selected = useAtlas((s) => s.selected)
  useEffect(() => {
    const surface = base.current!,
      ctx = surface.getContext('2d')!,
      labels = label.current!
    let w = 0,
      h = 0,
      dpr = 1,
      z = 4,
      center = merc([81, 22]),
      size = 8192,
      frame = 0,
      tween = 0,
      dead = false,
      hover = '',
      hits: Hit[] = [],
      old: number | null = null
    const shapes: Record<string, Shape[]> = {},
      images = new Map<string, HTMLImageElement>()
    const project = (p: Pos) => {
      const pt = merc(p)
      return { x: (pt.x - center.x) * size + w / 2, y: (pt.y - center.y) * size + h / 2 }
    }
    const world = (x: number, y: number) => ({
      x: center.x + (x - w / 2) / size,
      y: center.y + (y - h / 2) / size,
    })
    function schedule() {
      if (!frame && !dead) frame = window.setTimeout(paint, document.hidden ? 50 : 12)
    }
    function load(name: string) {
      if (shapes[name]) return
      shapes[name] = []
      fetch(base + (name.startsWith('h/') ? '/history/' + name.slice(2) : '/geo/' + name) + '.json')
        .then((r) => r.json())
        .then((fc) => {
          shapes[name] = compile(fc)
          schedule()
        })
        .catch(() => {
          if (!dead) setMessage('A map layer failed to load. Reload to retry.')
        })
    }
    for (const n of ['nations', 'india', 'states', 'rivers', 'lakes']) load(n)
    function paint() {
      frame = 0
      size = 512 * 2 ** z
      center.x = clamp(center.x, 0.56251 + w / 2 / size, 0.87499 - w / 2 / size)
      center.y = clamp(center.y, 0.31251 + h / 2 / size, 0.56249 - h / 2 / size)
      const { layers: l, year, game, selected: e, light } = useAtlas.getState()
      old = l.history && !game ? snapshot(year) : null
      if (old) load('h/' + old)
      const px = size / extent
      const tx = w / 2 - center.x * size,
        ty = h / 2 - center.y * size
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = '#14384c'
      ctx.fillRect(0, 0, w, h)
      function paths(
        n: string,
        fill: string | ((a: Shape) => string),
        stroke: string,
        width: number,
        opacity = 1,
        dash: number[] = []
      ) {
        if (opacity <= 0 || !shapes[n]) return
        ctx.save()
        ctx.translate(tx, ty)
        ctx.scale(px, px)
        ctx.globalAlpha = opacity
        ctx.lineWidth = width / px
        ctx.lineJoin = 'round'
        ctx.strokeStyle = stroke
        ctx.setLineDash(dash.map((v) => v / px))
        for (const a of shapes[n]) {
          const color = typeof fill === 'string' ? fill : fill(a)
          if (color) {
            ctx.fillStyle = color
            ctx.fill(a.path, 'evenodd')
          }
          if (stroke) {
            if (n === 'rivers') ctx.lineWidth = ((a.rank <= 4 ? 1.2 : 0.65) * clamp(z / 4, 0.7, 2)) / px
            ctx.stroke(a.path)
          }
        }
        ctx.restore()
      }
      paths('nations', '#afa578', '', 0)
      if (l.terrain) {
        const level = clamp(Math.floor(z + 0.55), 4, 6),
          n = 2 ** level,
          step = size / n
        ctx.globalAlpha = l.terrain / 100
        for (let x = Math.floor(-tx / step); x < Math.ceil((w - tx) / step); x++)
          for (let y = Math.floor(-ty / step); y < Math.ceil((h - ty) / step); y++) {
            if (x < (n * 36) / 64 || x >= (n * 56) / 64 || y < (n * 20) / 64 || y >= (n * 36) / 64) continue
            const key = base + '/terrain/' + level + '/' + x + '/' + y + '.webp'
            let im = images.get(key)
            if (!im) {
              im = new Image()
              im.onload = schedule
              im.src = key
              images.set(key, im)
              if (images.size > 125) images.delete(images.keys().next().value!)
            }
            const a = Math.round((tx + x * step) * dpr) / dpr,
              b = Math.round((ty + y * step) * dpr) / dpr
            if (im.naturalWidth)
              ctx.drawImage(
                im,
                a,
                b,
                Math.round((tx + (x + 1) * step) * dpr) / dpr - a,
                Math.round((ty + (y + 1) * step) * dpr) / dpr - b
              )
          }
        if (z >= 6.6) {
          const scale = size / 512
          for (
            let x = Math.max(385, Math.floor(-tx / scale));
            x < Math.min(393, Math.ceil((w - tx) / scale));
            x++
          )
            for (
              let y = Math.max(216, Math.floor(-ty / scale));
              y < Math.min(223, Math.ceil((h - ty) / scale));
              y++
            ) {
              const key = base + '/hills/9/' + x + '/' + y + '.webp'
              let im = images.get(key)
              if (!im) {
                im = new Image()
                im.onload = schedule
                im.src = key
                images.set(key, im)
              }
              if (im.naturalWidth)
                ctx.drawImage(
                  im,
                  Math.floor(tx + x * scale),
                  Math.floor(ty + y * scale),
                  Math.ceil(scale) + 1,
                  Math.ceil(scale) + 1
                )
            }
        }
        ctx.globalAlpha = 1
      }
      paths(
        'nations',
        (a) => (a.name === 'India' ? '' : '#091827'),
        '',
        0,
        l.borders ? (light ? 0.29 : 0.52) : 0.13
      )
      paths('nations', '', '#e2dfc2', 1, 0.0048 * l.borders, [4, 3])
      paths(
        'states',
        (a) =>
          ['#f2da88', '#e99736', '#cc642f', '#912a27', '#611833'][
            [10000, 40000, 90000, 160000].filter((v) => population[a.code] >= v).length
          ],
        '',
        0,
        l.people * 0.008
      )
      if (old) paths('h/' + old, (a) => atlasColor(a.group), '#ffedbf', 1.7, l.history * 0.009, [5, 3])
      if (l.hex && shapes.india?.length) {
        ctx.save()
        ctx.translate(tx, ty)
        ctx.scale(px, px)
        ctx.clip(shapes.india[0].path, 'evenodd')
        ctx.beginPath()
        const side = 14 * 2 ** (z - Math.round(z)),
          dx = side * 1.5,
          dy = side * Math.sqrt(3)
        for (let i = Math.floor(-tx / dx) - 1; i < (w - tx) / dx + 2; i++)
          for (let j = Math.floor(-ty / dy) - 1; j < (h - ty) / dy + 2; j++) {
            const x = (dx * i) / px,
              y = ((j + (i % 2) * 0.5) * dy) / px
            ctx.moveTo(x + side / px, y)
            ctx.lineTo(x + side / 2 / px, y - dy / 2 / px)
            ctx.lineTo(x - side / 2 / px, y - dy / 2 / px)
            ctx.lineTo(x - side / px, y)
          }
        ctx.lineWidth = 0.9 / px
        ctx.strokeStyle = 'rgba(34,32,12,' + l.hex * 0.005 + ')'
        ctx.stroke()
        ctx.restore()
      }
      paths('lakes', '#438da6', '', 0, l.water / 100)
      paths('rivers', '', '#6bbfdd', 1, l.water * 0.0085)
      for (const k of ['roads', 'rail'] as const)
        if (l[k]) {
          load(k)
          paths(k, '', k === 'roads' ? '#ffd38c' : '#582023', 1.5, l[k] / 100, k === 'rail' ? [4, 2] : [])
        }
      const code = e?.type === 'city' ? e.place[3] : e?.type === 'state' ? e.region.code : ''
      paths(
        'states',
        (a) => (a.code === code ? '#ffd97755' : a.code === hover ? '#ffe7a633' : ''),
        '#372717',
        2.15,
        l.borders * 0.006
      )
      paths('states', '', '#ffebba', 0.84, l.borders * 0.008)
      paths('india', '', '#3b2716', 4.2, l.borders * 0.007)
      paths('india', '', '#ffe098', 2, l.borders * 0.01)
      if (game) {
        const origin = project(game.origin.pos)
        for (const t of game.towns) {
          const p = project(t.pos)
          ctx.beginPath()
          ctx.arc(p.x, p.y, (size * game.influence) / 19000, 0, Math.PI * 2)
          ctx.fillStyle = '#ffcc5544'
          ctx.fill()
          ctx.strokeStyle = '#fed279'
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(origin.x, origin.y)
          ctx.quadraticCurveTo((origin.x + p.x) / 2, Math.min(origin.y, p.y) - 40, p.x, p.y)
          ctx.stroke()
        }
      }
      const points = e?.type === 'battle' ? e.battle.route : undefined
      path.current?.setAttribute(
        'd',
        points
          ? points
              .map((p, i) => {
                const a = project(p)
                return (i ? 'L' : 'M') + a.x + ' ' + a.y
              })
              .join(' ')
          : ''
      )
      hits = paintLabels(labels, {
        project,
        getZoom: () => z,
        getBounds: () => ({ toArray: () => [inverse(world(0, h)), inverse(world(w, 0))] }),
      })
    }
    function fly(pos: XY, level: number, duration = 550) {
      cancelAnimationFrame(tween)
      const min = Math.log2(Math.max(w / 0.312, h / 0.249) / 512),
        end = clamp(level, min, 10.6)
      const begin = performance.now(),
        a = center.x,
        b = center.y,
        c = z
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) duration = 0
      function update(t: number) {
        const q = duration ? clamp((t - begin) / duration, 0, 1) : 1,
          k = q * q * (3 - 2 * q)
        center = { x: a + (pos.x - a) * k, y: b + (pos.y - b) * k }
        z = c + (end - c) * k
        schedule()
        if (q < 1) tween = requestAnimationFrame(update)
      }
      update(begin)
    }
    function focus(init = false) {
      const f = useAtlas.getState().focus,
        sm = w <= 680,
        home = !f || f.home
      const bounds = home ? [67.6, 7.8, 97.85, 35.8] : f.bounds
      const left = home ? (sm ? 17 : Math.min(210, w * 0.15)) : sm ? 24 : Math.min(w * 0.4, 405),
        right = home ? (sm ? 17 : 64) : sm ? 30 : 116
      const top = sm ? (home ? 143 : 176) : home ? (h < 650 ? 76 : 97) : 157,
        bottom = sm ? (home ? 152 : Math.min(426, h * 0.55)) : home ? (h < 650 ? 99 : 132) : 174
      let level = f?.zoom || 5,
        xy = merc(f?.pos || [81, 22])
      if (bounds) {
        const a = merc(bounds),
          b = merc(bounds.slice(2))
        xy = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        level = Math.min(
          9.4,
          Math.log2(
            Math.min(
              Math.max(120, w - left - right) / (b.x - a.x),
              Math.max(135, h - top - bottom) / (a.y - b.y)
            ) / 512
          )
        )
      }
      const scale = 512 * 2 ** level
      fly(
        { x: xy.x - (left - right) / 2 / scale, y: xy.y - (top - bottom) / 2 / scale },
        level,
        init ? 0 : 580
      )
    }
    function resize() {
      w = surface.clientWidth
      h = surface.clientHeight
      dpr = Math.min(2, devicePixelRatio || 1)
      surface.width = w * dpr
      surface.height = h * dpr
      focus(true)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(surface)
    const unsub = useAtlas.subscribe((s, p) => {
      if (s.focus !== p.focus) focus()
      schedule()
    })
    function pick(x: number, y: number): Entry | undefined {
      const hit = hits.find((a) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h)
      if (hit) return hit.e
      const p = world(x, y)
      ctx.save()
      ctx.resetTransform()
      const inside = (s: Shape) => ctx.isPointInPath(s.path, p.x * extent, p.y * extent, 'evenodd')
      const territory = old && shapes['h/' + old]?.find(inside),
        state = useAtlas.getState().layers.borders && shapes.states?.find(inside)
      ctx.restore()
      if (useAtlas.getState().game) return undefined
      if (territory && old)
        return {
          name: territory.name,
          type: 'territory',
          pos: inverse(p),
          date: old,
          hint: 'Approximate region',
        }
      if (state) return stateEntries.find((e) => e.type === 'state' && e.region.code === state.code)
    }
    const fingers = new Map<number, XY>()
    let dragged = false
    const hide = () => {
      if (tip.current) tip.current.hidden = true
      if (hover) {
        hover = ''
        schedule()
      }
    }
    const magnify = (by: number, x = w / 2, y = h / 2, instant = false) => {
      const scale = 512 * 2 ** clamp(z + by, Math.log2(Math.max(w / 0.312, h / 0.249) / 512), 10.6),
        p = world(x, y)
      fly({ x: p.x - (x - w / 2) / scale, y: p.y - (y - h / 2) / scale }, z + by, instant ? 0 : 290)
      hide()
    }
    zoom.current = (by) => magnify(by)
    surface.onpointerdown = (e) => {
      cancelAnimationFrame(tween)
      surface.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      dragged = fingers.size > 1
      hide()
    }
    surface.onpointermove = (e) => {
      const x = e.clientX,
        y = e.clientY,
        p = fingers.get(e.pointerId)
      if (p) {
        const dx = x - p.x,
          dy = y - p.y
        if (!dragged && Math.abs(dx) + Math.abs(dy) < 4) return
        dragged = true
        const other = [...fingers.values()].find((q) => q !== p)
        if (other)
          magnify(
            Math.log2(
              Math.max(1, Math.hypot(other.x - x, other.y - y)) /
                Math.max(1, Math.hypot(other.x - p.x, other.y - p.y))
            ),
            (x + other.x) / 2,
            (y + other.y) / 2,
            true
          )
        else {
          center.x -= dx / size
          center.y -= dy / size
          schedule()
        }
        fingers.set(e.pointerId, { x, y })
        return
      }
      if (e.pointerType === 'touch') return
      const item = pick(x, y)
      surface.style.cursor = item ? 'pointer' : 'grab'
      if (item && tip.current) {
        const el = tip.current
        el.hidden = false
        el.textContent = item.name + ' · ' + item.hint
        el.style.left = clamp(x + 12, 8, w - el.offsetWidth - 10) + 'px'
        el.style.top = Math.max(6, y - 48) + 'px'
        const next = item.type === 'state' ? item.region.code : ''
        if (next !== hover) {
          hover = next
          schedule()
        }
      } else hide()
    }
    surface.onpointerleave = hide
    surface.onpointercancel = (e) => fingers.delete(e.pointerId)
    surface.onpointerup = (e) => {
      fingers.delete(e.pointerId)
      if (!dragged) {
        const item = pick(e.clientX, e.clientY)
        if (item) useAtlas.getState().choose(item, item.type !== 'state' && item.type !== 'territory')
      }
    }
    surface.onwheel = (e) => {
      e.preventDefault()
      magnify(clamp(-e.deltaY * 0.004, -0.6, 0.6), e.clientX, e.clientY, true)
    }
    surface.ondblclick = (e) => magnify(1, e.clientX, e.clientY)
    surface.onkeydown = (e) => {
      if (e.key === '+' || e.key === '=') magnify(1)
      else if (e.key === '-') magnify(-1)
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        fly(
          {
            x: center.x + ((e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * 90) / size,
            y: center.y + ((e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0) * 90) / size,
          },
          z,
          120
        )
      }
    }
    document.fonts.ready.then(schedule)
    return () => {
      surface.onpointermove =
        surface.onpointerdown =
        surface.onpointerup =
        surface.onpointerleave =
        surface.onpointercancel =
          null
      surface.onkeydown = surface.onwheel = surface.ondblclick = null
      dead = true
      unsub()
      ro.disconnect()
      clearTimeout(frame)
      cancelAnimationFrame(tween)
    }
  }, [])
  return (
    <>
      <canvas ref={base} tabIndex={0} aria-label="Interactive 2D map of India" className="map touch-none" />
      <canvas ref={label} className="labels" />
      <svg className="paths">
        <defs>
          <marker id="tip" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
            <path d="M0 0L6 3L0 6Z" fill="#ffcb79" />
          </marker>
        </defs>
        <path ref={path} className="march" markerEnd="url(#tip)" />
      </svg>
      <div ref={tip} className="tip glass" hidden />
      <button
        className="compass"
        aria-label="Return to India"
        title="Return to India"
        onClick={() => useAtlas.setState({ focus: { home: true } })}
      >
        <Compass angle={0} />
      </button>
      <div className="navtools">
        <div className="glass buttons">
          <button aria-label="Zoom in" onClick={() => zoom.current(1)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => zoom.current(-1)}>
            <Minus />
          </button>
        </div>
        <div className="glass buttons">
          <button
            title="Fit India"
            aria-label="Fit India"
            onClick={() => useAtlas.setState({ focus: { home: true } })}
          >
            <Scan />
          </button>
          {selected && (
            <button aria-label="Recenter selection" onClick={() => useAtlas.getState().choose(selected)}>
              <LocateFixed />
            </button>
          )}
        </div>
      </div>
      {message && <div className="loading">{message}</div>}
    </>
  )
}
