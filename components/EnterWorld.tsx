import { useEffect, useRef } from 'react'
import { Footprints } from 'lucide-react'
import { useAtlas } from '../lib/store'
import { cityEntry, type Entry, type Place } from '../lib/atlas'
import { blocked } from '../lib/simulation'
import { enterWorld, ownedTown, placeOf } from '../lib/controller'
import { featured, near, sceneTitle, support } from '../lib/world/places'
import { hasWebGL2, no3d } from '../lib/webgl'
/** From a sourced city record: leads to a clearly labelled fictional setup. */
export function EnterCity({ place }: { place: Place }) {
  const { patch } = useAtlas(),
    ok = hasWebGL2()
  return (
    <div className="enter">
      <button
        className="action primary full"
        disabled={!ok}
        onClick={() => patch({ pending: place, panel: 'simulation', selected: undefined, playing: false })}
      >
        <Footprints />
        Enter World
      </button>
      <small>
        {ok
          ? support(place[4]) === 'reconstruction'
            ? 'Alternate History · fictional 3D reconstruction. You confirm the setup first.'
            : 'Alternate History · generated regional landscape, not a model of ' +
              place[0] +
              '. You confirm the setup first.'
          : no3d}
      </small>
    </div>
  )
}
/** Inside a game: opens an owned town, or explains why a place is not open yet. */
export function EnterTown() {
  const { game, campaign, selected, entering, worldId, places } = useAtlas(),
    ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // Coming back from the world returns keyboard focus to where the visit began.
    if (worldId) {
      ref.current?.focus({ preventScroll: true })
      useAtlas.setState({ worldId: undefined })
    }
  }, [])
  if (!game) return null
  const picked = selected?.type === 'city' ? selected.place : undefined
  const owned = picked && ownedTown(picked[4])
  const place = owned ? picked : placeOf(game.origin)
  const ok = hasWebGL2()
  const reason =
    picked && !owned
      ? blocked(game, 'town', { name: picked[0], pos: [picked[1], picked[2]], id: picked[4] })
      : undefined
  return (
    <div className="enter">
      {place ? (
        <>
          <button
            ref={ref}
            className="action primary full"
            disabled={!ok || !!entering}
            onClick={() => enterWorld(place[4])}
          >
            <Footprints />
            {entering
              ? 'Preparing ' + entering + '…'
              : (campaign?.worlds[place[4]] ? 'Resume World' : 'Enter World') + ' · ' + place[0]}
          </button>
          <small>{ok ? sceneTitle(place[4], place[0]) : no3d}</small>
        </>
      ) : (
        places.length > 0 && (
          <small>{game.origin.name} cannot be matched to one map record, so it has no 3D world.</small>
        )
      )}
      {picked && !owned && (
        <p className="note">
          {picked[0]} is not yours yet.{' '}
          {reason
            ? 'Settling is blocked: ' + reason.toLowerCase() + '.'
            : 'Use “Settle a town” below, then enter it.'}
        </p>
      )}
    </div>
  )
}
/** Settlements to visit from a state or a kingdom record. */
export function worldsNear(e: Entry, places: Place[], count = 5): Entry[] {
  const inState = e.type === 'state' ? places.filter((p) => p[3] === e.region.code) : places
  const list = inState
    .map((p) => ({ p, d: near([p[1], p[2]], e.pos), f: featured[p[4]] ? 0 : 1 }))
    .filter((a) => e.type === 'state' || a.d < 4)
    .sort(
      (a, b) => a.f - b.f || (e.type === 'state' ? inState.indexOf(a.p) - inState.indexOf(b.p) : a.d - b.d)
    )
  return list.slice(0, count).map(({ p }) => {
    const e = cityEntry(p)
    return { ...e, hint: e.hint + (featured[p[4]] ? ' · 3D reconstruction' : ' · generated 3D') }
  })
}
