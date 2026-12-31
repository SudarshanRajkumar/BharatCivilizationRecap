import { useEffect, useState } from 'react'
import { FolderOpen, Footprints } from 'lucide-react'
import { useAtlas } from '../lib/store'
import { byCode, cityEntry, current, fmt, type Place } from '../lib/atlas'
import { start } from '../lib/simulation'
import { begin, enterWorld, load, loadOrList } from '../lib/controller'
import { listSaves, type SaveInfo } from '../lib/saves'
import { sceneTitle } from '../lib/world/places'
import type { Kit } from '../lib/world/state'
export function SaveList({ list, onPick }: { list: SaveInfo[]; onPick?: () => void }) {
  return (
    <div className="saves">
      {list.map((s) => (
        <button
          className="listrow"
          key={s.id}
          disabled={!!s.problem}
          onClick={() => {
            load(s.id)
            onPick?.()
          }}
        >
          <FolderOpen />
          <span>
            <b>{s.name}</b>
            <small>
              {s.problem
                ? 'Cannot be read: ' + s.problem + '. Left untouched'
                : s.home +
                  ' · ' +
                  fmt(s.year) +
                  ' · turn ' +
                  s.turn +
                  (s.worlds ? ' · 3D world' : '') +
                  (s.legacy ? ' · earlier format' : '')}
            </small>
          </span>
        </button>
      ))}
    </div>
  )
}
const nearest = (places: Place[], [x, y]: [number, number]) => {
  let best: Place | undefined,
    far = Infinity
  for (const p of places) {
    const d = Math.hypot(p[1] - x, p[2] - y)
    if (d < far) {
      best = p
      far = d
    }
  }
  return best
}
/** Starts a fictional game. With a pending city it also opens that city's 3D world. */
export default function Setup() {
  const { places, year, pending, notice, patch, choose } = useAtlas()
  const [from, setFrom] = useState(Math.min(year, 2099)),
    [realm, setRealm] = useState('River League'),
    [home, setHome] = useState<number | undefined>(pending?.[4]),
    [picked, setPicked] = useState(!!pending),
    [offer, setOffer] = useState<{ realm: string; place: Place }>(),
    [seed, setSeed] = useState(42),
    [rules, setRules] = useState<Kit['rules']>('relaxed'),
    [saves, setSaves] = useState<SaveInfo[]>([])
  // The city is resolved by ID against the whole index, never by its position in the short list.
  const choice = home === undefined ? places[0] : places.find((p) => p[4] === home)
  useEffect(() => {
    if (!pending) return
    let alive = true
    listSaves()
      .then((l) => alive && setSaves(l))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [pending])
  const short = places.slice(0, 130)
  const valid =
    !!choice &&
    !!realm.trim() &&
    Number.isInteger(from) &&
    !!from &&
    from >= -3000 &&
    from <= 2099 &&
    Number.isSafeInteger(seed)
  const go = () => {
    if (!choice) return
    begin(
      start(realm, { name: choice[0], pos: [choice[1], choice[2]], id: choice[4] }, from, seed),
      undefined,
      rules
    )
    if (pending) enterWorld(choice[4])
  }
  return (
    <>
      {pending ? (
        <>
          <div className="eyebrow">Fictional game · new</div>
          <h2>Enter {pending[0]}</h2>
          <p className="note">
            Entering a city starts an Alternate History game. Its people, land and events are invented. The
            sourced record for {pending[0]} stays exactly as it is.
          </p>
          {saves.length > 0 && (
            <>
              <h3>Continue a saved game</h3>
              <SaveList list={saves} />
              <h3>Or start a new one</h3>
            </>
          )}
        </>
      ) : (
        <p className="note">
          Fictional sandbox. Choose a starting date and a home settlement. The modern place names are
          geographic references.
        </p>
      )}
      <h3>Starting year</h3>
      <input
        aria-label="Starting year"
        className="full"
        type="number"
        min={-3000}
        max={2099}
        value={from}
        onChange={(e) => setFrom(+e.target.value)}
      />
      <small>
        {pending && year > 2099 ? 'A game must begin by 2099, so the date has moved. ' : ''}Use negative
        numbers for BCE. No year zero.
      </small>
      <h3>Choose a polity or name your own</h3>
      <div className="chips">
        {current(from).map((p) => (
          <button
            key={p.name}
            onClick={() => {
              const near = nearest(places, p.pos)
              if (picked && near && near[4] !== choice?.[4]) setOffer({ realm: p.name, place: near })
              else {
                setOffer(undefined)
                if (near && !picked) setHome(near[4])
              }
              setRealm(p.name)
            }}
          >
            {p.name}
          </button>
        ))}
      </div>
      <input
        className="full"
        aria-label="Civilization name"
        value={realm}
        maxLength={52}
        onChange={(e) => setRealm(e.target.value)}
      />
      {offer && choice && (
        <div className="note offer">
          The atlas places {offer.realm} near {offer.place[0]}. Your home is still {choice[0]}.
          <div className="row">
            <button className="action" onClick={() => setOffer(undefined)}>
              Keep {choice[0]}
            </button>
            <button
              className="action"
              onClick={() => {
                setHome(offer.place[4])
                setOffer(undefined)
              }}
            >
              Move to {offer.place[0]}
            </button>
          </div>
        </div>
      )}
      <h3>Home settlement</h3>
      <select
        className="full"
        aria-label="Home settlement"
        value={choice?.[4] ?? ''}
        onChange={(e) => {
          setHome(+e.target.value)
          setPicked(true)
          setOffer(undefined)
        }}
      >
        {short.map((a) => (
          <option key={a[4]} value={a[4]}>
            {a[0]} · {a[3]}
          </option>
        ))}
        {choice && !short.includes(choice) && (
          <option value={choice[4]}>
            {choice[0]} · {choice[3]}
          </option>
        )}
      </select>
      <small>
        {choice ? byCode[choice[3]].name + '. ' : ''}To begin anywhere else, find it on the map and choose
        Enter World.
      </small>
      <h3>Local rules</h3>
      <div className="chips" role="group" aria-label="Local rules">
        {(['relaxed', 'survival'] as const).map((r) => (
          <button key={r} aria-pressed={rules === r} onClick={() => setRules(r)}>
            {r === 'relaxed' ? 'Relaxed building' : 'Survival'}
          </button>
        ))}
      </div>
      <small>
        {rules === 'relaxed'
          ? 'Gather and build at your own pace.'
          : 'Adds health, stamina and hunger in the 3D world. You never lose belongings.'}
      </small>
      <h3>Random seed</h3>
      <input
        aria-label="Random seed"
        className="full"
        type="number"
        value={seed}
        onChange={(e) => setSeed(+e.target.value)}
      />
      {pending ? (
        <>
          <button className="action primary full" disabled={!valid} onClick={go}>
            <Footprints />
            Start and enter {choice?.[0]}
          </button>
          <small>{choice && sceneTitle(choice[4], choice[0])}</small>
          <div className="row">
            <button
              className="action"
              onClick={() => {
                patch({ pending: undefined })
                choose(cityEntry(pending), false)
              }}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <div className="row">
          <button className="action" disabled={!valid} onClick={go}>
            Start simulation
          </button>
          <button className="action" onClick={async () => setSaves(await loadOrList())}>
            <FolderOpen />
            Load
          </button>
        </div>
      )}
      {!pending && saves.length > 0 && <SaveList list={saves} />}
      <p role="status">{notice}</p>
    </>
  )
}
