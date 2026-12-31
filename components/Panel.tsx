import { useState } from 'react'
import {
  Anchor,
  Pickaxe,
  Leaf,
  Wheat,
  MapPin,
  ChevronRight,
  Layers3,
  X,
  Users,
  Map,
  Star,
  Compass,
  ExternalLink,
  Clock3,
  BookOpen,
  Swords,
  Landmark,
  MapPinned,
  Waypoints,
  Globe2,
  ChevronDown,
  PanelLeftOpen,
  Mountain,
  TrainFront,
  Route,
  Hexagon,
  Waves,
  Crown,
  Building2,
} from 'lucide-react'
import { useAtlas } from '../lib/store'
import {
  battleEntries,
  periodEntries,
  siteEntries,
  stateEntries,
  byCode,
  pop,
  popNote,
  links,
  fmt,
  lastYear,
  era,
  eras,
  snapshot,
  layerNames,
  cityEntry,
  findEntries,
  routes,
  type Entry,
  type Layer,
} from '../lib/atlas'
import { Dates } from './Timeline'
import { EntryRow } from './Header'
import Simulation from './Simulation'
import { base } from '../lib/base'
import { EnterCity, worldsNear } from './EnterWorld'
export function Ref({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a className="source" target="_blank" rel="noreferrer" href={url}>
      {children}
      <ExternalLink size={13} />
    </a>
  )
}
function Overview() {
  const { year, open, places, choose, patch, layers } = useAtlas()
  const modern = year >= 1950 && year <= lastYear
  const relevant = layers.wars
    ? battleEntries.filter((e) => e.type === 'battle' && e.battle.year === year)
    : []
  const entries = relevant.length
    ? relevant
    : periodEntries.filter((e) => e.type === 'history' && year >= e.period.start && year <= e.period.end)
  return (
    <section className="glass overview">
      <div className="hero">
        <button aria-label="Minimize overview" className="minimize" onClick={() => open('none')}>
          <ChevronDown size={17} />
        </button>
        <h2>
          {modern && !relevant.length ? (
            <>
              <span className="flag">
                <i />
              </span>
              India
            </>
          ) : year > lastYear ? (
            'Future scenario'
          ) : (
            fmt(year)
          )}
        </h2>
      </div>
      {modern && !relevant.length ? (
        <>
          <div className="facts">
            <button
              onClick={() => {
                if (places.length) choose(cityEntry(places[0]))
              }}
            >
              <Star />
              Capital<strong>New Delhi</strong>
            </button>
            <button onClick={() => open('sources')}>
              <Users />
              Population <small>2011</small>
              <strong>1.21B</strong>
            </button>
            <button onClick={() => open('regions')}>
              <Map />
              Regions<strong>28 states · 8 UTs</strong>
            </button>
          </div>
          <button className="linkrow" onClick={() => open('regions')}>
            <Globe2 /> Explore regions <ChevronRight />
          </button>
        </>
      ) : year > lastYear ? (
        <div className="inner">
          <p>Beyond the historical record. Build a fictional society and advance to 2100.</p>
          <button
            className="action"
            onClick={() => {
              patch({ playing: false })
              open('simulation')
            }}
          >
            Start scenario
          </button>
        </div>
      ) : (
        <div className="inner">
          <h3>{relevant.length ? 'From the archive' : 'In this period'}</h3>
          {entries.map((e, i) => (
            <EntryRow key={i} item={e} />
          ))}
          {!entries.length && <p>No dated records in this window.</p>}
        </div>
      )}
    </section>
  )
}
const icons = {
  terrain: Mountain,
  borders: Map,
  cities: Building2,
  water: Waves,
  hex: Hexagon,
  history: Clock3,
  dynasties: Crown,
  wars: Swords,
  sites: Landmark,
  people: Users,
  roads: Route,
  rail: TrainFront,
  trade: Anchor,
  agriculture: Wheat,
  ecology: Leaf,
  resources: Pickaxe,
}
function Layers() {
  const { layers, layer, year, open } = useAtlas()
  return (
    <>
      <p className="muted">Adjust each visible layer with its opacity slider.</p>
      {(Object.keys(layerNames) as Layer[]).map((k, i) => {
        const Icon = icons[k],
          a = layers[k]
        return (
          <div key={k}>
            {[0, 5, 9].includes(i) && (
              <h3>{i === 0 ? 'Base map' : i === 5 ? 'History & culture' : 'Modern reference'}</h3>
            )}
            <div className="layer">
              <button role="switch" aria-checked={a > 0} onClick={() => layer(k)}>
                <Icon />
                {layerNames[k]}
                <span className="switch" />
              </button>
              {a > 0 && (
                <input
                  aria-label={layerNames[k] + ' opacity'}
                  type="range"
                  min={1}
                  max={100}
                  value={a}
                  onChange={(e) => layer(k, +e.target.value)}
                />
              )}
            </div>
            {k === 'history' && a > 0 && (
              <button className="note" onClick={() => open('dates')}>
                {snapshot(year)
                  ? 'Approximate atlas · ' + fmt(snapshot(year)!)
                  : 'No nearby snapshot. Pick a dated map.'}
              </button>
            )}
            {k === 'people' && a > 0 && (
              <p>2011 totals by historical census unit. Successor regions share one total.</p>
            )}
          </div>
        )
      })}
      <button className="linkrow" onClick={() => open('sources')}>
        <BookOpen />
        Legend & sources
        <ChevronRight />
      </button>
    </>
  )
}
function Regions() {
  const { patch, open } = useAtlas()
  return (
    <>
      <div className="chips">
        {Object.entries(routes).map(([name, pos], i) => (
          <button
            key={name}
            onClick={() => {
              patch({ focus: { pos, zoom: i === 0 ? 5.65 : i === 1 ? 7.7 : 5.7 } })
              open('none')
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <h3>Modern administrative units</h3>
      {stateEntries.map((e) => (
        <EntryRow key={e.name} item={e} />
      ))}
    </>
  )
}
function Detail({ e }: { e: Entry }) {
  const { places, open, choose, date } = useAtlas()
  const b = e.type === 'battle' ? e.battle : undefined,
    p = e.type === 'history' ? e.period : undefined
  const r =
    e.type === 'city'
      ? byCode[e.place[3]]
      : e.type === 'state'
        ? e.region
        : e.type === 'heritage'
          ? byCode[e.site.code]
          : null
  const nearby = [...siteEntries, ...battleEntries].filter(
    (t) => t.name !== e.name && Math.hypot(t.pos[0] - e.pos[0], t.pos[1] - e.pos[1]) < 1.1
  )
  return (
    <div className="details">
      <span className="eyebrow">{e.hint}</span>
      <h2>{e.type === 'history' ? e.period.name : e.name}</h2>
      <div className="coords">
        <MapPin size={14} />
        {e.pos[1].toFixed(3)}° N &nbsp; {e.pos[0].toFixed(3)}° E
      </div>
      {e.type === 'city' && <EnterCity place={e.place} />}
      {b && (
        <>
          <p className="note">{b.confidence}</p>
          <p>{b.background}</p>
          {b.routeNote && (
            <>
              <h3>Campaign · schematic</h3>
              <p>{b.routeNote}</p>
              <p className="muted">Animation indicates sequence only.</p>
            </>
          )}
          <h3>Participants</h3>
          <p>{b.parties}</p>
          <p>{b.leaders}</p>
          {b.strengths && <p>{b.strengths}</p>}
          <h3>{b.kind === 'context' ? 'Process' : 'Strategy & organization'}</h3>
          <p>{b.tactics}</p>
          <h3>Outcome & consequences</h3>
          <p>{b.outcome}</p>
          <p>{b.impact}</p>
          <p className="note">{b.caveat}</p>
          {b.year !== 0 && (
            <div className="row">
              {[-1, 1].map((i) => (
                <button
                  className="action"
                  key={i}
                  onClick={() => {
                    date(b.year + i)
                    open('overview')
                  }}
                >
                  {i === 1 ? 'After' : 'Before'} · {fmt(b.year + i)}
                </button>
              ))}
            </div>
          )}
          <h3>Sources</h3>
          {b.sources.map(([label, url]) => (
            <Ref key={url} url={url}>
              {label}
            </Ref>
          ))}
          <button className="linkrow" onClick={() => open('wars')}>
            <Swords />
            Conflict archive
            <ChevronRight />
          </button>
        </>
      )}
      {p && (
        <>
          <h3>{p.place}</h3>
          <p>{p.summary}</p>
          <p className="note">{p.uncertainty}</p>
          {p.anchors?.length && (
            <>
              <h3>Other period sites</h3>
              {p.anchors.map((a) => (
                <button className="listrow" key={a.name} onClick={() => choose({ ...e, ...a })}>
                  <MapPin />
                  {a.name}
                </button>
              ))}
            </>
          )}
          <Ref url={p.source[1]}>{p.source[0]}</Ref>
          <h3>Settlements you can enter</h3>
          <p className="muted">Modern towns near this record. Entering one starts a fictional game.</p>
          {worldsNear(e, places, 4).map((a) => (
            <EntryRow key={a.name} item={a} />
          ))}
        </>
      )}
      {e.type === 'territory' && (
        <>
          <p>
            Approximate area in the {fmt(e.date)} reconstruction. Some areas represent cultural regions or
            dependencies. Edges are generalized and clipped to the South Asia view.
          </p>
          <Ref url={links.history}>Historical Basemaps · A. Ourednik et al.</Ref>
        </>
      )}
      {e.type === 'theme' && (
        <>
          <p>{e.point.summary}</p>
          <Ref url={e.point.source}>Thematic source</Ref>
        </>
      )}
      {e.type === 'river' && (
        <>
          <p>
            The marker identifies a segment of the river on the modern physical map. Courses and names can
            change across geography and time.
          </p>
          <Ref url={links.map}>Natural Earth · 1:10m rivers</Ref>
        </>
      )}
      {e.type === 'heritage' && (
        <>
          <p>{e.site.summary}</p>
          <p className="muted">Approximate site location in the modern landscape.</p>
          <Ref url={e.site.url}>
            {e.site.unesco ? 'UNESCO World Heritage Centre' : 'Regional site reference'}
          </Ref>
        </>
      )}
      {r && (
        <>
          {e.type !== 'state' && (
            <button className="listrow" onClick={() => choose(stateEntries.find((a) => a.name === r.name)!)}>
              <Map /> {r.name}
              <ChevronRight />
            </button>
          )}
          {e.type === 'city' && (
            <Ref url={'https://www.geonames.org/' + e.place[4] + '/'}>GeoNames settlement record</Ref>
          )}
          {e.type === 'state' && (
            <>
              <h3>Administrative centres</h3>
              <p>{r.centers.join(' · ')}</p>
              <h3>Population · 2011</h3>
              <p>
                {pop(r.code)} · {popNote(r.code)}
              </p>
              <Ref url={links.census}>Census totals, table 8.7</Ref>
              <h3>Explore settlements</h3>
              <p className="muted">Each opens a map record first. All of them offer a fictional 3D world.</p>
              {worldsNear(e, places, 6).map((a) => (
                <EntryRow key={a.name} item={a} />
              ))}
              {siteEntries.some((a) => a.type === 'heritage' && a.site.code === r.code) && <h3>Heritage</h3>}
              {siteEntries
                .filter((a) => a.type === 'heritage' && a.site.code === r.code)
                .map((a) => (
                  <EntryRow key={a.name} item={a} />
                ))}
              <Ref url={links.map}>Modern borders · Natural Earth</Ref>
            </>
          )}
        </>
      )}
      {nearby.length > 0 && e.type !== 'state' && (
        <>
          <h3>Nearby in the archive</h3>
          {nearby.slice(0, 7).map((a) => (
            <EntryRow key={a.name} item={a} />
          ))}
        </>
      )}
    </div>
  )
}
function Archive({ war }: { war: boolean }) {
  const [q, setQ] = useState('')
  const { warRange, patch, layer, layers, open } = useAtlas(),
    key = war ? 'wars' : 'sites'
  const list = war
    ? battleEntries.filter(
        (e) => e.type === 'battle' && (warRange === 'All eras' || era(e.battle.year) === warRange)
      )
    : siteEntries
  return (
    <>
      <button className="listrow" role="switch" aria-checked={!!layers[key]} onClick={() => layer(key)}>
        Show markers
        <span className="switch" />
      </button>
      <input
        className="full"
        aria-label="Filter archive"
        placeholder={war ? 'Battle, year, commander…' : 'Search heritage…'}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {war && (
        <select
          aria-label="Filter warfare era"
          className="full"
          value={warRange}
          onChange={(e) => patch({ warRange: e.target.value })}
        >
          <option>All eras</option>
          {eras.slice(0, -1).map(([n, s]) => (
            <option key={n}>{s}</option>
          ))}
        </select>
      )}
      <p className="muted">
        {war
          ? 'Markers span the selected era. Open a record to visit its date. Shared locations appear separately below.'
          : 'A selection of heritage sites, shown in their present locations.'}
      </p>
      {findEntries(list, q).map((e) => (
        <EntryRow key={e.name} item={e} />
      ))}
      {!findEntries(list, q).length && <p>No records match these filters.</p>}
      <button className="action" onClick={() => open('none')}>
        View map
      </button>
    </>
  )
}
function Sources() {
  return (
    <>
      <h3>Explore the map</h3>
      <p>
        Drag to pan, scroll or pinch to zoom. Select a marker or a modern region. Use / to search and Esc to
        go back. Focus the map for arrow keys and + or −.
      </p>
      <p>
        Gold outlines show the present-day reference. A star marks the national capital. Blue lines trace
        rivers. Crossed swords mark conflicts. Hollow diamonds mark political events. A question mark
        indicates an undated tradition. Teal diamonds identify heritage.
      </p>
      <p>
        3D requires WebGL 2. Other devices use the same geography on a 2D canvas. Relief is vertically
        exaggerated. The hex grid is decorative.
      </p>
      <h3>Historical evidence</h3>
      <p>
        Castle pins are representative sites from a whole window. Regional polygons are approximate snapshots,
        sometimes cultural areas. Colours distinguish groups, not strength. Some small polities are absent. No
        borders are interpolated.
      </p>
      <p>
        Each record links to its sources. Animated links show sequence between known locations. Exact routes,
        timings and unsupported troop estimates are omitted.
      </p>
      <Ref url={links.history}>Historical Basemaps · A. Ourednik et al.</Ref>
      <Ref url={base + '/history/COPYING.txt'}>Modified regional extracts · GPL 3.0</Ref>
      <h3>Geography & statistics</h3>
      <p>
        Natural Earth uses de facto boundaries. Disputed areas, including Kashmir and parts of the Himalayan
        frontier, may differ from official Indian maps and other claims. Boundaries are generalized for
        regional use. No sovereignty position is implied.
      </p>
      <Ref url={links.map}>Natural Earth · public domain</Ref>
      <Ref url={links.geo}>GeoNames · modified India extract</Ref>
      <Ref url="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 licence</Ref>
      <p>
        Mapzen Terrain Tiles via AWS. Global ETOPO1 terrain data, NOAA. Global GMTED2010 and SRTM terrain data
        courtesy of the U.S. Geological Survey.
      </p>
      <Ref url={links.terrain}>Elevation credits</Ref>
      <p>
        Population is the 2011 census count, irrespective of timeline year. Andhra Pradesh and Telangana share
        a 2011 figure, as do Ladakh and Jammu & Kashmir. The two former western territories are summed. Roads
        and rail are generalized reference networks. Trade, agriculture, minerals and ecology are selected
        regional examples. Tap a teal marker to see the source and date.
      </p>
      <Ref url={links.census}>Economic Survey 2023–24 · Table 8.7</Ref>
      <h3>Alternate History</h3>
      <p>
        All simulated population, resources, influence, events and political outcomes are fictional. The
        starting date selects the technology window. A turn represents one year. Saves stay on this device.
      </p>
    </>
  )
}
const panels = {
  layers: ['Map layers', Layers3],
  wars: ['Historical warfare', Swords],
  sites: ['Cultural heritage', Landmark],
  detail: ['Atlas record', MapPin],
  regions: ['Explore regions', MapPinned],
  sources: ['Guide & sources', BookOpen],
  dates: ['Year & era', Clock3],
  simulation: ['Alternate History', Waypoints],
} as const
export default function PanelView() {
  const { panel, open, selected, game, year } = useAtlas()
  if (panel === 'overview') return <Overview />
  if (panel === 'none')
    return (
      <button className="glass minimized" onClick={() => open(game ? 'simulation' : 'overview')}>
        <PanelLeftOpen size={18} />
        {game ? 'Simulation' : year >= 1950 && year <= lastYear ? 'India' : fmt(year)}
      </button>
    )
  const [name, Icon] = panels[panel]
  return (
    <aside
      className={'glass panel ' + panel}
      key={panel + (game ? '' : selected?.name || '')}
      aria-label={name}
    >
      <div className="panelHead">
        <Icon size={19} />
        <h2>{name}</h2>
        <button aria-label="Close panel" onClick={() => open(game ? 'none' : 'overview')}>
          <X size={18} />
        </button>
      </div>
      <div className="scroll">
        {panel === 'layers' ? (
          <Layers />
        ) : panel === 'detail' && selected ? (
          <Detail e={selected} />
        ) : panel === 'wars' || panel === 'sites' ? (
          <Archive war={panel === 'wars'} />
        ) : panel === 'regions' ? (
          <Regions />
        ) : panel === 'dates' ? (
          <Dates />
        ) : panel === 'simulation' ? (
          <Simulation />
        ) : (
          <Sources />
        )}
      </div>
    </aside>
  )
}
