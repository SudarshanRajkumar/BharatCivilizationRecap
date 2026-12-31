'use client'
import { useEffect, useState } from 'react'
import AtlasMap from '../components/Map'
import Header from '../components/Header'
import PanelView from '../components/Panel'
import AskDialog from '../components/Ask'
import WorldGate from '../components/WorldGate'
import { Timeline, TimeBadge } from '../components/Timeline'
import { useAtlas } from '../lib/store'
import { nextYear } from '../lib/controller'
import { base } from '../lib/base'
import { type Entry, type Place } from '../lib/atlas'
export default function Page() {
  const { light, patch, open, game, panel, view, playing, speed, dirty } = useAtlas()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    Promise.all(
      ['/geo/places.json', '/geo/waterways.json'].map((url) => fetch(base + url).then((r) => r.json()))
    )
      .then(([places, water]) => {
        if (alive)
          patch({
            places: places as Place[],
            waterways: water.map(([name, x, y]: [string, number, number]): Entry => ({
              name,
              pos: [x, y],
              type: 'river',
              hint: 'River · representative point',
            })),
          })
      })
      .catch(() => setFailed(true))
    return () => {
      alive = false
    }
  }, [patch])
  // The page never unmounts, so autoplay has one timer whichever panel is open.
  const running = !!game && playing && view === 'atlas'
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => void nextYear(), 1300 / speed)
    return () => clearInterval(t)
  }, [running, speed])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const inWorld = view === 'world'
  return (
    <main
      className={
        (light ? 'light ' : '') + (game ? 'playing ' : '') + (inWorld ? 'inWorld ' : '') + 'view-' + panel
      }
    >
      {/* The map stays mounted so its camera and layers are exactly as they were on return. */}
      <div className="atlasLayer" inert={inWorld} aria-hidden={inWorld}>
        <AtlasMap />
      </div>
      {inWorld ? (
        <WorldGate />
      ) : (
        <>
          <Header />
          <TimeBadge />
          <PanelView />
          <Timeline />
          {failed && (
            <button className="loading glass" onClick={() => location.reload()}>
              Place index unavailable · Retry
            </button>
          )}
          <button className="credit" onClick={() => open('sources')}>
            Natural Earth · GeoNames · Mapzen
          </button>
        </>
      )}
      <AskDialog />
    </main>
  )
}
