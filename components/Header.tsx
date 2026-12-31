import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Sun,
  Moon,
  Search,
  BookOpen,
  History,
  ChevronDown,
  Swords,
  Landmark,
  Layers3,
  Flag,
  MapPin,
  Crown,
  Map,
  Waypoints,
  BookMarked,
  X,
  MapPinned,
  Waves,
} from 'lucide-react'
import { useAtlas } from '../lib/store'
import {
  themeEntries,
  battleEntries,
  periodEntries,
  stateEntries,
  siteEntries,
  cityEntry,
  findEntries,
  type Entry,
  type Panel,
} from '../lib/atlas'
import { leaveGame } from '../lib/controller'
import { Wheel } from './Compass'
export function EntryRow({
  item,
  onSelect,
  active,
}: {
  item: Entry
  onSelect?: () => void
  active?: boolean
}) {
  const choose = useAtlas((s) => s.choose)
  const Icon = {
    theme: MapPin,
    state: Map,
    city: MapPin,
    history: Crown,
    battle: Swords,
    heritage: Landmark,
    river: Waves,
    territory: Flag,
  }[item.type]
  return (
    <button
      className={'listrow ' + (active ? 'active' : '')}
      onClick={() => {
        choose(item)
        onSelect?.()
      }}
    >
      <Icon size={17} />
      <span>
        <b>{item.name}</b>
        <small>{item.hint}</small>
      </span>
    </button>
  )
}
function SearchBar() {
  const { places, waterways, game, choose, open } = useAtlas()
  const [q, setQ] = useState(''),
    [show, setShow] = useState(false),
    [index, setIndex] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  const list = useMemo(
    () =>
      game
        ? places.map(cityEntry)
        : [
            ...stateEntries,
            ...siteEntries,
            ...battleEntries,
            ...periodEntries,
            ...themeEntries,
            ...waterways,
            ...places.map(cityEntry),
          ],
    [places, waterways, !!game]
  )
  const results = useMemo(
    () =>
      q
        ? findEntries(list, q).slice(0, 25)
        : game
          ? list.slice(0, 6)
          : ['New Delhi', 'Manipur', 'Kangla Fort', 'Battle of Imphal', 'Mauryan Empire', 'Loktak Lake']
              .map((t) => list.find((e) => e.name === t))
              .filter((e) => !!e),
    [q, list, game]
  )
  function close() {
    setShow(false)
    setQ('')
    setIndex(0)
    ref.current?.blur()
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (document.activeElement === ref.current && ref.current?.closest('.searching')) close()
        else open(game ? 'simulation' : 'overview')
        return
      }
      if (
        (e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) &&
        !['INPUT', 'SELECT'].includes((e.target as Element).tagName)
      ) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [game, open])
  return (
    <div
      className={'searchbox ' + (show ? 'searching' : '')}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setShow(false)
      }}
    >
      <Search size={19} />
      <input
        ref={ref}
        placeholder={game ? 'Find a settlement…' : 'Search places, battles, dynasties…'}
        aria-label="Search atlas"
        value={q}
        onFocus={() => setShow(true)}
        onChange={(e) => {
          setQ(e.target.value)
          setIndex(0)
          setShow(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[index]) {
            choose(results[index])
            close()
          }
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            const n = Math.max(0, Math.min(results.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)))
            setIndex(n)
            document.querySelectorAll('.results .listrow')[n]?.scrollIntoView({ block: 'nearest' })
          }
        }}
      />
      {show ? (
        <button aria-label="Close search" onClick={close}>
          <X size={18} />
        </button>
      ) : (
        <kbd>/</kbd>
      )}
      {show && (
        <div className="results glass" onMouseDown={(e) => e.preventDefault()}>
          <h3>{q ? 'Search results' : 'Explore the atlas'}</h3>
          {results.length ? (
            results.map((r, i) => <EntryRow key={i} item={r} active={i === index} onSelect={close} />)
          ) : (
            <p>No matches in this edition.</p>
          )}
        </div>
      )}
    </div>
  )
}
export default function Header() {
  const { game, patch, open, panel, light, layer, layers } = useAtlas(),
    [modes, setModes] = useState(false)
  function toggle(n: Panel) {
    if (n === 'wars' || n === 'sites') {
      const key = n === 'wars' ? 'wars' : 'sites'
      layer(key, panel === n ? 0 : 100)
      if (panel !== n) layer(key === 'wars' ? 'sites' : 'wars', 0)
    }
    open(panel === n ? 'overview' : n)
  }
  return (
    <>
      <header className="glass">
        <button
          className="brand"
          aria-label="BharatCiv home"
          onClick={() => {
            open(game ? 'simulation' : 'overview')
            patch({ focus: { home: true } })
          }}
        >
          <Wheel />
          <span>
            Bharat<span>Civ</span>
          </span>
        </button>
        <SearchBar />
        <div className="headerButtons">
          <div
            className="mode"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setModes(false)
            }}
          >
            <button
              className="modeBtn"
              aria-expanded={modes}
              aria-label="Switch mode"
              onClick={() => setModes(!modes)}
            >
              {game ? <Waypoints /> : <History />}
              <span>{game ? 'Alternate History' : 'Historical Replay'}</span>
              <ChevronDown size={15} />
            </button>
            {modes && (
              <div className="glass modeMenu">
                <button
                  className="listrow"
                  onClick={() => {
                    if (game) leaveGame()
                    else open('overview')
                    setModes(false)
                  }}
                >
                  <History />
                  <span>
                    <b>Historical Replay</b>
                    <small>Explore sourced records</small>
                  </span>
                </button>
                <button
                  className="listrow"
                  onClick={() => {
                    open('simulation')
                    patch({ playing: false })
                    setModes(false)
                  }}
                >
                  <Waypoints />
                  <span>
                    <b>Alternate History</b>
                    <small>Fictional strategy sandbox</small>
                  </span>
                </button>
              </div>
            )}
          </div>
          <div className="divider" />
          <button aria-label="Change theme" title="Change theme" onClick={() => patch({ light: !light })}>
            {light ? <Moon /> : <Sun />}
          </button>
          <button
            aria-label="Atlas guide and sources"
            title="Atlas guide and sources"
            onClick={() => toggle('sources')}
          >
            <BookOpen />
          </button>
        </div>
      </header>
      {!game && ['overview', 'none'].includes(panel) && (
        <nav aria-label="Map tools" className="quick">
          <button aria-label="Map layers" className="glass" onClick={() => toggle('layers')}>
            <Layers3 />
            <span>Map layers</span>
          </button>
          <button
            className="glass"
            aria-label="Warfare"
            aria-pressed={!!layers.wars}
            onClick={() => {
              if (layers.wars) layer('wars', 0)
              else toggle('wars')
            }}
          >
            <Swords />
            <span>Warfare</span>
          </button>
          <button
            className="glass"
            aria-label="Heritage"
            aria-pressed={!!layers.sites}
            onClick={() => {
              if (layers.sites) layer('sites', 0)
              else toggle('sites')
            }}
          >
            <Landmark />
            <span>Heritage</span>
          </button>
          <button aria-label="Regions" className="glass regional" onClick={() => toggle('regions')}>
            <MapPinned />
            <span>Regions</span>
          </button>
        </nav>
      )}
      {game && panel !== 'simulation' && (
        <button className="quick glass return" onClick={() => open('simulation')}>
          <BookMarked />
          Resume simulation
        </button>
      )}
    </>
  )
}
