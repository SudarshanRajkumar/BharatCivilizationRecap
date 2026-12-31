import { useState } from 'react'
import { StepForward } from 'lucide-react'
import { useAtlas } from '../../lib/store'
import { fmt } from '../../lib/atlas'
import { blocked, indicators, projects, type Project } from '../../lib/simulation'
import { build, nextYear, setTax } from '../../lib/controller'
import { changes, rank } from '../../lib/civilization'
import { roles } from '../../lib/world/rules'
import { Paths } from '../Simulation'
import type { App } from './app'
import { useHud } from './hud'
import { Work } from './Panels'
// Agreements and public works without a building of their own. The rest are confirmed as blueprints.
const policy: Project[] = [
  'culture',
  'trust',
  'pact',
  'allied',
  'routes',
  'influence',
  'frontier',
  'energy',
  'climate',
  'forest',
]
/** The overhead panel. It reads and changes the same annual game as the atlas. */
export function Strategy({ app }: { app: App }) {
  const { game: g, lastYearReport } = useAtlas(),
    [turning, setTurning] = useState(false),
    tab = useHud((h) => h.tab)
  useHud((h) => h.rev)
  if (!g) return null
  const s = app.session,
    r = rank(g),
    { income, upkeep } = indicators(g),
    report =
      lastYearReport && lastYearReport.after.year === g.year
        ? changes(lastYearReport.before, lastYearReport.after)
        : undefined
  return (
    <aside className="glass strategy" aria-label="Overhead strategy">
      <div className="panelHead">
        <div>
          <h2>{g.name}</h2>
          <small>
            {fmt(g.year)} · {r.name}
          </small>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {(
          [
            ['year', 'The year'],
            ['people', 'People'],
            ['policy', 'Policy'],
          ] as const
        ).map(([k, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => useHud.setState({ tab: k })}>
            {n}
          </button>
        ))}
      </div>
      <div className="scroll">
        {tab === 'year' && (
          <>
            <button
              className="action primary full"
              disabled={turning || g.year >= 2100}
              onClick={async () => {
                setTurning(true)
                await nextYear()
                setTurning(false)
              }}
            >
              <StepForward />
              {g.year >= 2100 ? 'The scenario ends in 2100' : 'Next year'}
            </button>
            <p className="muted">
              Income {income} · upkeep {upkeep}. Walking and local days never move this date.
            </p>
            {report ? (
              <>
                <h3>
                  What changed · {fmt(lastYearReport!.before.year)} to {fmt(g.year)}
                </h3>
                <p>{g.log[0]}</p>
                <div className="report">
                  {report.map(([n, a, b]) => (
                    <div key={n}>
                      {n}
                      <span>
                        {a.toLocaleString('en-IN')} →{' '}
                        <b className={b > a ? 'up' : 'down'}>{b.toLocaleString('en-IN')}</b>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="report">
                {(
                  [
                    ['Treasury', g.treasury],
                    ['Food', g.food],
                    ['Water', g.water],
                    ['Farming', g.farm],
                    ['Woodland', g.forest],
                    ['Stability', g.stability],
                    ['Population', g.population.toLocaleString('en-IN')],
                  ] as const
                ).map(([n, v]) => (
                  <div key={n}>
                    {n} <b>{v}</b>
                  </div>
                ))}
              </div>
            )}
            {r.next && (
              <>
                <h3>Next standing · {r.next.name}</h3>
                <p>{r.next.need}.</p>
              </>
            )}
            <Paths />
          </>
        )}
        {tab === 'people' && (
          <>
            <p className="muted">
              {s.citizens.length} represented {s.citizens.length === 1 ? 'resident' : 'residents'},{' '}
              {s.housing} beds. The realm counts {g.population.toLocaleString('en-IN')} people in all. Only a
              few appear here.
            </p>
            {s.state.people.map((p) => (
              <div className="person" key={p.id}>
                <button className="listrow" onClick={() => app.find(p.x, p.z)}>
                  <span>
                    <b>{p.name}</b>
                    <small>
                      {p.citizen ? roles[p.role][0] : 'Not settled'} · {p.task}
                    </small>
                  </span>
                </button>
                {p.citizen ? (
                  <Work app={app} id={p.id} />
                ) : (
                  <button
                    className="action"
                    disabled={!!s.refusal(p)}
                    onClick={() => app.tell(s.recruit(p.id))}
                  >
                    {s.refusal(p) || 'Invite to settle'}
                  </button>
                )}
              </div>
            ))}
            {s.state.farms.length > 0 && <h3>Farms</h3>}
            {s.state.farms.map((f) => (
              <button className="listrow" key={f.id} onClick={() => app.open('farm', f.id)}>
                <span>
                  <b>{s.farmName(f)}</b>
                  <small>
                    {s.ripeness(f)}% grown ·{' '}
                    {s.state.people.find((p) => p.farm === f.id)?.name || 'no farmer'}
                  </small>
                </span>
              </button>
            ))}
          </>
        )}
        {tab === 'policy' && (
          <>
            <h3>Tax rate · {g.tax}%</h3>
            <input
              aria-label="Tax rate"
              type="range"
              min="4"
              max="30"
              value={g.tax}
              onChange={(e) => setTax(+e.target.value)}
            />
            <h3>Agreements and works</h3>
            {policy.map((k) => {
              const [name, cost, effect] = projects[k],
                why = blocked(g, k)
              return (
                <button
                  key={k}
                  className="listrow"
                  disabled={!!why}
                  onClick={() => {
                    const x = build(k)
                    app.tell(
                      x.ok
                        ? {
                            ok: true,
                            note: name + '. Treasury ' + x.before.treasury + ' → ' + x.after.treasury,
                          }
                        : x
                    )
                  }}
                >
                  <span>
                    <b>{name}</b>
                    <small>{why || effect}</small>
                  </span>
                  <b>{cost}</b>
                </button>
              )
            })}
            <p className="muted">
              Schools, wells, markets and other civic buildings are confirmed from Blueprints.
            </p>
          </>
        )}
      </div>
      <p className="hint">
        Drag to orbit · wheel to zoom · WASD to pan · click people, farms and buildings · C to return
      </p>
    </aside>
  )
}
