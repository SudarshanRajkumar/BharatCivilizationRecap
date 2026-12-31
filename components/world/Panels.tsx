import { useState } from 'react'
import { Check, Moon, UserPlus } from 'lucide-react'
import { useAtlas } from '../../lib/store'
import { links } from '../../lib/atlas'
import { projects } from '../../lib/simulation'
import { count } from '../../lib/world/bag'
import {
  bagSize,
  buildings,
  durability,
  farmRules,
  hotbarSize,
  itemName,
  locked,
  recipes,
  roles,
  type BuildingKind,
  type Item,
  type Role,
} from '../../lib/world/rules'
import { billText } from '../../lib/world/session'
import { talk } from '../../lib/world/guide'
import { shapes } from '../../lib/world/places'
import type { App } from './app'
import { useHud, type Quality } from './hud'
import { Icon, Needs, SlotFace } from './Overlay'
const useRev = () => useHud((h) => h.rev)
export function Bag({ app }: { app: App }) {
  useRev()
  const s = app.session,
    [from, setFrom] = useState<number>()
  const click = (i: number) => {
    if (from === undefined) {
      if (s.kit.slots[i]) setFrom(i)
      else if (i < hotbarSize) app.select(i)
      return
    }
    if (from !== i) s.swap(from, i)
    setFrom(undefined)
    useHud.setState((h) => ({ rev: h.rev + 1 }))
  }
  return (
    <div className="bagGrid">
      <section>
        <h3>Your bag</h3>
        <div className="slots">
          {Array.from({ length: bagSize }, (_, i) => {
            const a = s.kit.slots[i]
            return (
              <button
                key={i}
                className={(i < hotbarSize ? 'quickSlot ' : '') + (from === i ? 'picked' : '')}
                aria-label={'Slot ' + (i + 1) + (a ? ', ' + a.n + ' ' + itemName(a.item) : ', empty')}
                title={a ? itemName(a.item) : undefined}
                onClick={() => click(i)}
              >
                <SlotFace app={app} i={i} />
              </button>
            )
          })}
        </div>
        <p className="muted">
          {from !== undefined
            ? 'Choose where to put the ' + itemName(s.kit.slots[from]!.item).toLowerCase() + '.'
            : 'Choose an item, then a slot, to move it. The first row is your hotbar.'}
        </p>
        {s.kit.slots.every((a) => !a) && (
          <p className="note">
            You arrived with nothing. Hold left click on a tree or a loose rock to begin.
          </p>
        )}
      </section>
      <section>
        <h3>Craft by hand</h3>
        {recipes.map((r) => {
          const short = s.missing(r.needs).length > 0
          return (
            <button
              key={r.id}
              className="listrow recipe"
              aria-disabled={short}
              onClick={() => app.tell(s.craft(r.id))}
            >
              <Icon item={r.makes} app={app} />
              <span>
                <b>
                  {itemName(r.makes)}
                  {r.count > 1 && ' × ' + r.count}
                </b>
                <Needs needs={r.needs} app={app} />
                <small>{r.note}</small>
              </span>
            </button>
          )
        })}
      </section>
    </div>
  )
}
export function Plans({ app }: { app: App }) {
  useRev()
  const { game } = useAtlas()
  if (!game) return null
  const kinds = Object.keys(buildings) as BuildingKind[]
  const row = (k: BuildingKind) => {
    const r = buildings[k],
      wait = locked(k, game)
    return (
      <button key={k} className="plan" onClick={() => app.startPlan(k)} aria-disabled={!!wait}>
        <b>{r.name}</b>
        <small>{r.summary}</small>
        <Needs needs={r.needs} app={app} />
        {r.project && (
          <small className="civic">
            {projects[r.project][0]} · {projects[r.project][1]} treasury · {projects[r.project][2]}
          </small>
        )}
        {wait && <small className="short">{wait}</small>}
      </button>
    )
  }
  return (
    <>
      <p className="note">
        Anything can be built by hand from loose blocks. A hut is a physical structure and leaves the national
        economy alone. Only a blueprint marked with a civic project changes the annual game, once, at the
        moment you confirm it.
      </p>
      <h3>Land</h3>
      <div className="planGrid">
        <button className="plan" onClick={() => app.startPlan('farm')}>
          <b>Farm plot</b>
          <small>
            Nine cells of {shapes[app.session.state.meta.profile].crop} beside open water. Needs a hoe with{' '}
            {farmRules.wear} uses left.
          </small>
          <span className="needs">
            <span className={count(app.session.kit.slots, 'hoe') ? 'ok' : 'short'}>
              <Icon item="hoe" app={app} />
              Hoe {Math.min(1, count(app.session.kit.slots, 'hoe'))}/1
            </span>
          </span>
          <small className="civic">
            {projects.farm[0]} · {projects.farm[1]} treasury · {projects.farm[2]}
          </small>
        </button>
        {(['road', 'bridge', 'grove'] as const).map(row)}
      </div>
      <h3>Shelter, storage and defence</h3>
      <div className="planGrid">{(['shelter', 'home', 'store', 'gate'] as const).map(row)}</div>
      <h3>Civic buildings</h3>
      <div className="planGrid">
        {kinds.filter((k) => buildings[k].project && !['road', 'grove'].includes(k)).map(row)}
      </div>
    </>
  )
}
export function Talk({ app, id }: { app: App; id: number }) {
  useRev()
  const { game } = useAtlas(),
    s = app.session,
    p = s.state.people.find((a) => a.id === id),
    [said, setSaid] = useState<string>()
  if (!p) return <p>They have moved on.</p>
  const { greeting, lines } = talk(s, p, game),
    why = s.refusal(p)
  return (
    <>
      <div className="speaker">
        <b>{p.name}</b>
        <small>
          {p.citizen
            ? roles[p.role][0]
            : p.role === 'farmer' && id === 1
              ? 'Farmer · lives nearby'
              : 'Newcomer · ' + roles[p.role][0].toLowerCase()}{' '}
          · {p.task}
        </small>
      </div>
      <blockquote aria-live="polite">{said || greeting}</blockquote>
      <div className="asks">
        {lines.map((l) => (
          <button key={l.ask} className="listrow" onClick={() => setSaid(l.answer)}>
            {l.ask}
          </button>
        ))}
      </div>
      {p.citizen ? (
        <Work app={app} id={id} />
      ) : (
        <>
          <button className="action primary full" disabled={!!why} onClick={() => app.tell(s.recruit(id))}>
            <UserPlus />
            Invite {p.name} to settle
          </button>
          {why && <small className="short">{why}.</small>}
        </>
      )}
    </>
  )
}
/** Role and plot for one resident. Shared by the conversation and the overhead panel. */
export function Work({ app, id }: { app: App; id: number }) {
  useRev()
  const s = app.session,
    p = s.state.people.find((a) => a.id === id)
  if (!p) return null
  return (
    <div className="work">
      <label>
        Work
        <select
          aria-label={'Work for ' + p.name}
          value={p.role}
          onChange={(e) => app.tell(s.employ(id, e.target.value as Role))}
        >
          {(Object.keys(roles) as Role[]).map((r) => (
            <option key={r} value={r}>
              {roles[r][0]}
            </option>
          ))}
        </select>
      </label>
      {p.role === 'farmer' && (
        <label>
          Plot
          <select
            aria-label={'Plot for ' + p.name}
            value={p.farm ?? ''}
            disabled={!s.state.farms.length}
            onChange={(e) => {
              if (e.target.value) app.tell(s.assign(id, +e.target.value))
            }}
          >
            <option value="">{s.state.farms.length ? 'Choose a plot' : 'No plots yet'}</option>
            {s.state.farms.map((f) => (
              <option key={f.id} value={f.id}>
                {s.farmName(f)}
              </option>
            ))}
          </select>
        </label>
      )}
      <small>{roles[p.role][1]}.</small>
    </div>
  )
}
export function Farm({ app, id }: { app: App; id: number }) {
  useRev()
  const s = app.session,
    f = s.state.farms.find((a) => a.id === id)
  if (!f) return <p>This plot no longer exists.</p>
  const by = s.state.people.find((p) => p.farm === id),
    free = s.citizens
  return (
    <>
      <h2>{s.farmName(f)}</h2>
      <div className="cells" aria-label={s.ripeness(f) + '% grown'}>
        {f.cells.map((v, i) => (
          <i
            key={i}
            className={v < 0 ? 'bare' : v >= 3 ? 'ripe' : 'young'}
            style={{ '--g': Math.max(0, v) / 3 } as React.CSSProperties}
          />
        ))}
      </div>
      <p>
        {s.ripeness(f)}% grown. {f.yield} {f.crop} harvested over {f.cycles} full{' '}
        {f.cycles === 1 ? 'cycle' : 'cycles'}.
        {s.season !== 'normal' &&
          (s.season === 'dry' ? ' A dry year slows growth.' : ' A wet year speeds growth.')}
      </p>
      <label className="work">
        Farmer
        <select
          aria-label="Farmer for this plot"
          value={by?.id ?? ''}
          onChange={(e) => e.target.value && app.tell(s.assign(+e.target.value, id))}
        >
          <option value="">{free.length ? 'Choose a resident' : 'Invite someone to settle first'}</option>
          {free.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {roles[p.role][0]}
            </option>
          ))}
        </select>
      </label>
      {by && (
        <p className="note">
          {by.name}: {by.task}
        </p>
      )}
      <p className="muted">
        The harvest fills the village store. The national farming index rose once, when this plot was
        confirmed, and does not rise again with each harvest.
      </p>
    </>
  )
}
export function Store({ app }: { app: App }) {
  useRev()
  const s = app.session,
    held = (Object.entries(s.state.store) as [Item, number][]).filter(([, n]) => n > 0)
  const mine = [...new Set(s.kit.slots.filter((a) => a && !durability[a.item]).map((a) => a!.item))]
  return (
    <>
      <p>
        {s.stored} of {s.capacity} spaces used. Residents eat one measure of grain each per local day.
      </p>
      <h3>In the store</h3>
      {!held.length && <p className="muted">Empty. Harvests and gathered timber arrive here.</p>}
      {held.map(([k, n]) => (
        <div className="stockRow" key={k}>
          <Icon item={k} app={app} />
          <span>
            {itemName(k)} <b>{n}</b>
          </span>
          <button className="action" onClick={() => app.tell(s.withdraw(k, Math.min(10, n)))}>
            Take {Math.min(10, n)}
          </button>
        </div>
      ))}
      <h3>From your bag</h3>
      {!mine.length && <p className="muted">Nothing to store.</p>}
      {mine.map((k) => (
        <div className="stockRow" key={k}>
          <Icon item={k} app={app} />
          <span>
            {itemName(k)} <b>{count(s.kit.slots, k)}</b>
          </span>
          <button className="action" onClick={() => app.tell(s.deposit(k))}>
            Store all
          </button>
        </div>
      ))}
      <button
        className="action full"
        onClick={() => {
          if (app.tell(s.rest())) app.close()
        }}
      >
        <Moon />
        Rest until morning
      </button>
      <small>Only local time passes.</small>
    </>
  )
}
export function Market({ app }: { app: App }) {
  useRev()
  const { game } = useAtlas(),
    s = app.session,
    merchant = s.citizens.find((p) => p.role === 'merchant')
  return (
    <>
      <p>
        {merchant
          ? merchant.name + ' keeps this stall.'
          : 'No merchant yet. Give a resident this work first.'}{' '}
        Goods change hands here, not treasury. Trade standing {game?.trade ?? 0} sets the return.
      </p>
      {s.offers().map((o, i) => (
        <div className="stockRow" key={i}>
          <span>
            Give <b>{billText(o.give)}</b>
            <br />
            Receive <b>{billText(o.get)}</b>
          </span>
          <button
            className="action"
            disabled={!merchant || s.missing(o.give).length > 0}
            onClick={() => app.tell(s.trade(i))}
          >
            Trade
          </button>
        </div>
      ))}
    </>
  )
}
export const controls: [keys: string, what: string][] = [
  ['W A S D', 'Walk'],
  ['Mouse or arrows', 'Look'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump, swim up'],
  ['Left click or F', 'Hold to gather'],
  ['Right click or G', 'Place, eat'],
  ['E', 'Talk, use, work on a site'],
  ['I', 'Bag and crafting'],
  ['B', 'Blueprints'],
  ['R', 'Turn a blueprint'],
  ['1–9 or wheel', 'Choose a slot'],
  ['V', 'First or third person'],
  ['C', 'Overhead view'],
  ['M', 'Map of India'],
  ['Esc', 'Menu'],
]
export const touchControls: typeof controls = [
  ['Stick', 'Walk. Push to the edge to sprint'],
  ['Drag anywhere', 'Look'],
  ['Gather', 'Hold on a tree, rock or plant'],
  ['Place', 'Set down the selected item'],
  ['Use', 'Talk, open, work on a site'],
  ['Jump', 'Jump, swim up'],
  ['Hammer', 'Blueprints'],
  ['Orbit', 'Overhead view. Pinch to zoom'],
]
export function Pause({ app }: { app: App }) {
  const { quality, stats, touch } = useHud(),
    { dirty, campaign } = useAtlas(),
    [saving, setSaving] = useState(false)
  useRev()
  const { meta } = app.session.state,
    kit = app.session.kit
  return (
    <div className="bagGrid">
      <section>
        <button className="action primary full" onClick={() => app.close()}>
          Resume
        </button>
        <button
          className="action full"
          disabled={saving}
          onClick={async () => {
            setSaving(true)
            await app.save()
            setSaving(false)
          }}
        >
          {!dirty && campaign?.savedAt ? <Check /> : null}
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button className="action full" onClick={() => app.askLeave()}>
          Return to the map of India
        </button>
        <button
          className="action full"
          onClick={() => {
            app.tell(app.session.recall())
            app.close()
          }}
        >
          Stuck? Return to the arrival path
        </button>
        <p className="muted">
          {dirty
            ? 'You have unsaved changes.'
            : campaign?.savedAt
              ? 'Everything is saved.'
              : 'Not saved yet.'}{' '}
          Saves stay in this browser on this device.
        </p>
        <h3>Graphics</h3>
        <div className="chips" role="group" aria-label="Graphics quality">
          {(['light', 'balanced', 'high'] as Quality[]).map((q) => (
            <button key={q} aria-pressed={quality === q} onClick={() => app.setQuality(q)}>
              {q[0].toUpperCase() + q.slice(1)}
            </button>
          ))}
        </div>
        {stats && (
          <small className="stats">
            {stats.fps} fps · worst {stats.worst} ms · {stats.cpu} ms script · {stats.chunks} chunks ·{' '}
            {stats.calls} draws · {Math.round(stats.triangles / 1000)}k triangles
            {stats.memory ? ' · ' + stats.memory + ' MB heap' : ''}
          </small>
        )}
        <h3>Local rules</h3>
        <div className="chips" role="group" aria-label="Local rules">
          {(['relaxed', 'survival'] as const).map((r) => (
            <button
              key={r}
              aria-pressed={kit.rules === r}
              onClick={() => {
                kit.rules = r
                app.session.onDirty?.()
              }}
            >
              {r === 'relaxed' ? 'Relaxed building' : 'Survival'}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>Controls</h3>
        <dl className="controls">
          {(touch ? touchControls : controls).map(([k, w]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{w}</dd>
            </div>
          ))}
        </dl>
        <h3>About this place</h3>
        <p className="muted">
          {meta.name} at {meta.pos[1].toFixed(3)}° N, {meta.pos[0].toFixed(3)}° E is a modern locator only.
          The land, people and buildings here are invented. They are not surveyed streets, historical
          buildings or battle positions.
        </p>
        <p className="muted">
          {meta.terrain.source === 'fallback'
            ? 'No local elevation tile was available, so the skyline is generated.'
            : 'The skyline follows local elevation tiles, about ' +
              meta.terrain.elevation +
              ' m here. Walkable ground is generated.'}{' '}
          Terrain Tiles: Mapzen, ETOPO1 (NOAA), GMTED2010 and SRTM (USGS).{' '}
          <a href={links.terrain} target="_blank" rel="noreferrer">
            Credits
          </a>
        </p>
      </section>
    </div>
  )
}
