'use client'
import { useEffect, useState, useRef } from 'react'
import { Plus, Minus, Scan, Mountain, LocateFixed } from 'lucide-react'
import type { Map as GLMap } from 'maplibre-gl'
import { useAtlas } from '../lib/store'
import { basemap, styler, addGrid } from '../lib/style'
import { stateEntries, type Pos, snapshot, type Entry } from '../lib/atlas'
import { paintLabels, type Hit } from '../lib/labels'
import { Compass } from './Compass'
import { base } from '../lib/base'
import type { MapboxOverlay } from '@deck.gl/mapbox'

export default function AtlasMap() {
  const node = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    route = useRef<SVGPathElement>(null),
    map = useRef<GLMap | null>(null)
  const tooltip = useRef<HTMLDivElement>(null),
    [angle, setAngle] = useState(0),
    [raised, setRaised] = useState(false)
  const [error, setError] = useState(''),
    [ready, setReady] = useState(false),
    [fallback, setFallback] = useState(false)
  const selected = useAtlas((s) => s.selected),
    game = useAtlas((s) => s.game)
  useEffect(() => {
    if (fallback) return
    let disposed = false,
      off: () => void = () => {},
      hits: Hit[] = [],
      hover = '',
      drawId = 0
    const glCanvas = document.createElement('canvas'),
      gl = glCanvas.getContext('webgl2')
    if (!gl) {
      setFallback(true)
      return
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    import('maplibre-gl')
      .then(({ Map }) => {
        if (disposed) return
        const m = new Map({
          container: node.current!,
          style: basemap(),
          center: [80, 22],
          zoom: 3.6,
          minZoom: 2.35,
          maxZoom: 10.6,
          attributionControl: false,
          renderWorldCopies: false,
          dragRotate: true,
          pitchWithRotate: false,
          fadeDuration: 0,
          maxBounds: [
            [22.51, -21.9],
            [134.99, 55.7],
          ],
        })
        map.current = m
        const home = (duration = 680) => {
          const w = m.getContainer().clientWidth,
            h = m.getContainer().clientHeight,
            sm = w <= 680
          const side = Math.max(12, Math.min(w * 0.045, 80))
          m.fitBounds(
            [
              [67.6, 7.8],
              [97.85, 35.8],
            ],
            {
              bearing: 0,
              pitch: 0,
              padding: {
                top: sm ? 143 : h < 650 ? 74 : 96,
                bottom: sm ? 158 : h < 650 ? 100 : 126,
                left: sm ? 15 : side + Math.max(0, Math.min(w - 700, 148)),
                right: sm ? 15 : side,
              },
              duration,
              essential: false,
            }
          )
        }
        home(0)
        function redraw() {
          drawId = 0
          if (!canvas.current || disposed) return
          hits = paintLabels(canvas.current, m)
          const target = useAtlas.getState().selected
          if (route.current) {
            const points = target?.type === 'battle' ? target.battle.route : undefined
            route.current.setAttribute(
              'd',
              points
                ? points
                    .map((p, i) => {
                      const a = m.project(p)
                      return (i ? 'L' : 'M') + a.x + ' ' + a.y
                    })
                    .join(' ')
                : ''
            )
          }
        }
        function draw() {
          if (!drawId) drawId = requestAnimationFrame(redraw)
        }
        function focus() {
          const f = useAtlas.getState().focus
          if (!f || f.home) {
            home()
            return
          }
          const w = m.getContainer().clientWidth,
            sm = w <= 680,
            h = m.getContainer().clientHeight
          const left = sm ? 32 : Math.min(410, w * 0.4),
            bottom = sm ? Math.min(h * 0.55, 426) : 171
          if (f.bounds) {
            const [a, b, c, d] = f.bounds
            m.fitBounds(
              [
                [a, b],
                [c, d],
              ],
              {
                padding: { left, top: sm ? 163 : 164, right: sm ? 36 : 128, bottom },
                maxZoom: 9.4,
                duration: 870,
              }
            )
          } else if (f.pos)
            m.easeTo({
              center: f.pos,
              zoom: f.zoom ?? 6,
              offset: [sm ? 0 : 120, sm ? -90 : -20],
              duration: 800,
            })
        }
        m.on('move', () => {
          draw()
          setAngle(m.getBearing())
        })
        m.on('resize', draw)
        m.on('error', (e) => {
          console.warn(e.error.message)
          if (!disposed && /WebGL|context lost|style is not done/i.test(e.error.message)) setFallback(true)
        })
        m.on('load', () => {
          if (disposed) return
          addGrid(m)
          const sync = styler(m, setError)
          sync(useAtlas.getState())
          if (useAtlas.getState().focus) focus()
          off = useAtlas.subscribe((s, prev) => {
            sync(s)
            if (s.focus !== prev.focus) focus()
            if (
              s.layers !== prev.layers ||
              s.selected !== prev.selected ||
              s.year !== prev.year ||
              s.places !== prev.places ||
              s.warRange !== prev.warRange ||
              s.game !== prev.game ||
              s.waterways !== prev.waterways
            )
              draw()
          })
          setReady(true)
          draw()
          document.fonts.ready.then(draw)
          const pick = (x: number, y: number): Entry | undefined => {
            const marker = hits.find((a) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h)
            if (marker) return marker.e
            const s = useAtlas.getState(),
              date = s.layers.history && snapshot(s.year)
            if (s.game) return undefined
            const feat = m.queryRenderedFeatures([x, y], {
              layers: [...(date ? ['old'] : []), ...(s.layers.borders ? ['regions'] : [])],
            })[0]
            if (feat?.layer.id === 'old' && date) {
              const pos = m.unproject([x, y])
              return {
                type: 'territory',
                name: feat.properties.name,
                pos: [pos.lng, pos.lat],
                date,
                hint: 'Approximate region',
              }
            }
            return feat
              ? stateEntries.find((e) => e.type === 'state' && e.region.code === feat.properties.code)
              : undefined
          }
          function clear() {
            if (hover) {
              m.setFeatureState({ source: 'states', id: hover }, { hover: false })
              hover = ''
            }
            if (tooltip.current) tooltip.current.hidden = true
            m.getCanvas().style.cursor = ''
          }
          m.on('mousemove', ({ point: { x, y } }) => {
            if (m.isMoving()) return
            const item = pick(x, y)
            clear()
            if (!item) return
            m.getCanvas().style.cursor = 'pointer'
            if (item.type === 'state') {
              hover = item.region.code
              m.setFeatureState({ source: 'states', id: hover }, { hover: true })
            }
            if (!tooltip.current) return
            const el = tooltip.current
            el.hidden = false
            el.textContent = item.name + ' · ' + item.hint
            el.style.left = Math.max(10, Math.min(x + 15, innerWidth - el.offsetWidth - 12)) + 'px'
            el.style.top = Math.max(y - 44, 10) + 'px'
          })
          m.on('mouseout', clear)
          m.on('movestart', clear)
          m.on('click', ({ point: { x, y } }) => {
            const item = pick(x, y)
            clear()
            if (item) useAtlas.getState().choose(item, item.type !== 'state' && item.type !== 'territory')
          })
        })
      })
      .catch(() => {
        if (!disposed) setFallback(true)
      })
    return () => {
      disposed = true
      off()
      cancelAnimationFrame(drawId)
      map.current?.remove()
      map.current = null
    }
  }, [fallback])
  const networkKey = game?.towns.map((t) => t.name).join('|')
  const cities = game?.towns,
    // The overlay polls for redraws, so it is taken down while the 3D world covers the map.
    hidden = useAtlas((s) => s.view === 'world')
  useEffect(() => {
    const m = map.current
    if (!m || !ready || !cities || fallback || hidden) return
    let dispose = false,
      overlay: MapboxOverlay | undefined
    Promise.all([import('@deck.gl/mapbox'), import('@deck.gl/layers')])
      .then(([{ MapboxOverlay }, { ArcLayer, ScatterplotLayer }]) => {
        if (dispose) return
        overlay = new MapboxOverlay({
          layers: [
            new ScatterplotLayer({
              id: 'influence',
              data: cities,
              getPosition: (t) => t.pos,
              getRadius: (game?.influence ?? 10) * 2000,
              getFillColor: [255, 197, 75, 55],
              stroked: true,
              getLineColor: [255, 213, 110, 170],
              lineWidthMinPixels: 1,
            }),
            new ArcLayer({
              id: 'trade',
              data: cities.slice(1),
              getSourcePosition: () => cities[0].pos,
              getTargetPosition: (t) => t.pos,
              getWidth: 2,
              getSourceColor: [254, 211, 100],
              getTargetColor: [117, 227, 195],
            }),
          ],
        })
        m.addControl(overlay)
      })
      .catch(() => setError('Simulation overlay unavailable.'))
    return () => {
      dispose = true
      if (overlay && m.hasControl(overlay)) m.removeControl(overlay)
    }
  }, [networkKey, ready, fallback, game?.influence, hidden])
  const tilt = () => {
    const m = map.current
    if (!m || !ready) return
    if (!m.getSource('dem'))
      m.addSource('dem', {
        type: 'raster-dem',
        tiles: [location.origin + base + '/dem/{z}/{x}/{y}.png'],
        tileSize: 256,
        encoding: 'terrarium',
        minzoom: 4,
        maxzoom: 6,
        bounds: [45.1, -5.6, 118, 45],
      })
    m.setTerrain(raised ? null : { source: 'dem', exaggeration: 3 })
    m.easeTo({ pitch: raised ? 0 : 46, duration: 700 })
    setRaised(!raised)
  }
  return (
    <>
      <div ref={node} className="map" aria-label="Interactive map of South Asia" />
      {fallback && <CanvasMap />}
      {!fallback && <canvas className="labels" ref={canvas} />}
      <div className="vignette" />
      {!fallback && (
        <svg className="paths" aria-hidden>
          <defs>
            <marker id="tip" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
              <path d="M0 0L6 3L0 6Z" fill="#ffcb79" />
            </marker>
          </defs>
          <path ref={route} className="march" markerEnd="url(#tip)" />
        </svg>
      )}
      {!ready && !fallback && <div className="loading">Surveying the landscape…</div>}
      <div ref={tooltip} hidden className="tip glass" />
      {error && (
        <button className="tip glass" onClick={() => setError('')}>
          {error} ×
        </button>
      )}
      {!fallback && (
        <>
          <button
            className="compass"
            onClick={() => map.current?.resetNorth()}
            title="Reset north"
            aria-label="Reset north"
          >
            <Compass angle={angle} />
          </button>
          <div className="navtools">
            <div className="glass buttons">
              <button title="Zoom in" aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>
                <Plus />
              </button>
              <button title="Zoom out" aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>
                <Minus />
              </button>
            </div>
            <div className="glass buttons">
              <button
                title="Fit India"
                aria-label="Fit India"
                onClick={() => {
                  useAtlas.setState({ focus: { home: true } })
                  if (raised) tilt()
                }}
              >
                <Scan />
              </button>
              <button title="3D terrain" aria-label="3D terrain" aria-pressed={raised} onClick={tilt}>
                <Mountain />
                <small>3D</small>
              </button>
              {selected && (
                <button
                  title="Recenter selection"
                  aria-label="Recenter selection"
                  onClick={() => useAtlas.getState().choose(selected)}
                >
                  <LocateFixed />
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}
import dynamic from 'next/dynamic'
const CanvasMap = dynamic(() => import('./CanvasMap'), { ssr: false })
