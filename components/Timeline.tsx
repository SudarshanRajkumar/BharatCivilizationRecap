import { useEffect, useState } from 'react'
import {
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Columns2,
  Clock3,
  Check,
  Milestone,
} from 'lucide-react'
import { useAtlas } from '../lib/store'
import {
  era,
  eras,
  fmt,
  fromSlider,
  toSlider,
  ticks,
  snapshot,
  battles,
  periods,
  clampYear,
  lastYear,
  years,
} from '../lib/atlas'
const stops = [
  ...new Set([...ticks, ...years, ...battles.map((b) => b.year), ...periods.map((p) => p.start), lastYear]),
].sort((a, b) => a - b)
export function Timeline() {
  const { date, playing, speed, year, patch, open, panel, compare, game } = useAtlas()
  const move = (dir: number, run = false) => {
    const state = useAtlas.getState()
    const filtered = battles.filter((b) => state.warRange === 'All eras' || era(b.year) === state.warRange)
    const choices = state.layers.wars ? [...new Set(filtered.map((b) => b.year))] : stops
    const end = choices.at(-1)!
    const next =
      run && year >= end
        ? choices[0]
        : dir > 0
          ? (choices.find((n) => n > year) ?? choices[0])
          : (choices.findLast((n) => n < year) ?? end)
    date(next, run && next !== end)
    if (run || useAtlas.getState().panel === 'none') open('overview')
  }
  useEffect(() => {
    if (!playing || game) return
    const t = setTimeout(() => move(1, true), 1700 / speed)
    return () => clearTimeout(t)
  })
  if (game) return null
  const fraction = toSlider(year) / 90
  return (
    <footer className="glass timeline">
      <button
        className="dateSelect"
        onClick={() => open(panel === 'dates' ? 'overview' : 'dates')}
        aria-label="Select year and era"
      >
        <div>
          <strong>{fmt(year)}</strong>
          <span>{era(year)}</span>
        </div>
        <ChevronDown size={17} />
      </button>
      <div className="transport">
        <button aria-label="Previous milestone" title="Previous milestone" onClick={() => move(-1)}>
          <SkipBack size={17} fill="currentColor" />
        </button>
        <button
          className="play"
          aria-label={playing ? 'Pause' : 'Play timeline'}
          onClick={() => {
            if (playing) patch({ playing: false })
            else if (year >= lastYear) {
              date(
                useAtlas.getState().layers.wars
                  ? (battles.find(
                      (b) =>
                        useAtlas.getState().warRange === 'All eras' ||
                        era(b.year) === useAtlas.getState().warRange
                    )?.year ?? battles[0].year)
                  : -3000,
                true
              )
              open('overview')
            } else move(1, true)
          }}
        >
          {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <button aria-label="Next milestone" title="Next milestone" onClick={() => move(1)}>
          <SkipForward size={17} fill="currentColor" />
        </button>
        <button
          className="speed"
          aria-label="Change speed"
          onClick={() => patch({ speed: speed === 4 ? 1 : speed * 2 })}
        >
          {speed}×
        </button>
      </div>
      <div className="track">
        <div
          className="rule"
          style={{
            background: 'linear-gradient(90deg,var(--gold) ' + fraction + '%,var(--line) ' + fraction + '%)',
          }}
        />
        {ticks.map((t, i) => (
          <button
            key={t}
            style={{ left: (i * 100) / 9 + '%' }}
            onClick={() => {
              date(t)
              open('overview')
            }}
            className={'tick t' + i}
          >
            <i />
            {t < 0 ? fmt(t) : t === 1 ? '1 CE' : t}
          </button>
        ))}
        <input
          type="range"
          min="0"
          max="9000"
          value={Math.round(toSlider(year))}
          aria-label="Historical year"
          aria-valuetext={fmt(year)}
          onChange={(e) => {
            date(fromSlider(+e.target.value))
            if (panel === 'none' || panel === 'detail') open('overview')
          }}
        />
      </div>
      <button
        className="compareBtn"
        aria-label="Compare years"
        title="Compare years"
        aria-pressed={compare !== undefined}
        onClick={() => {
          patch({ compare: compare === undefined ? year : undefined, playing: false })
          open('dates')
        }}
      >
        <Columns2 size={19} />
      </button>
    </footer>
  )
}
export function Dates() {
  const { year, date, open, compare, patch } = useAtlas(),
    [value, setValue] = useState('' + Math.abs(year)),
    [bce, setBce] = useState(year < 0)
  useEffect(() => {
    setBce(year < 0)
    setValue('' + Math.abs(year))
  }, [year])
  return (
    <>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          date(clampYear(+value * (bce ? -1 : 1)))
          open('overview')
        }}
      >
        <input
          type="number"
          aria-label="Year number"
          min="1"
          max={bce ? 3000 : 2100}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <select
          aria-label="Calendar"
          value={bce ? 'BCE' : 'CE'}
          onChange={(e) => setBce(e.target.value === 'BCE')}
        >
          <option>BCE</option>
          <option>CE</option>
        </select>
        <button className="action">Go</button>
      </form>
      {compare !== undefined && (
        <p>Saved {fmt(compare)}. Choose a second date, then switch between the two maps.</p>
      )}
      <h3>Jump to an era</h3>
      {eras.map(([n, name]) => (
        <button
          className="listrow"
          key={n}
          onClick={() => {
            date(n)
            open('overview')
          }}
        >
          <Clock3 />
          <b>{name}</b>
          <small>{fmt(n)}</small>
        </button>
      ))}
      <h3>Reconstructed regions</h3>
      <div className="chips">
        {years.map((n) => (
          <button
            key={n}
            aria-pressed={snapshot(year) === n}
            onClick={() => {
              date(n)
              useAtlas.getState().layer('history', 70)
              open('overview')
            }}
          >
            {fmt(n)}
          </button>
        ))}
      </div>
      <p>
        Tick spacing varies by era. Playback visits dated milestones. With warfare enabled it follows the
        conflict archive.
      </p>
    </>
  )
}
export function TimeBadge() {
  const { year, compare, patch, date, layers, game, open } = useAtlas(),
    y = layers.history ? snapshot(year) : null
  if (game) return null
  return (
    <div className="timebadge">
      {compare !== undefined && (
        <div className="glass row">
          <button
            onClick={() => {
              patch({ compare: year })
              date(compare)
            }}
          >
            <Columns2 size={17} />
            Switch to {fmt(compare)}
          </button>
          <button aria-label="Finish comparing" onClick={() => patch({ compare: undefined })}>
            <Check size={18} />
          </button>
        </div>
      )}
      {year < 1947 && (
        <button className="glass" onClick={() => open('dates')}>
          <Milestone size={16} />
          {y ? 'Approx. regions · ' + fmt(y) : 'Period sites · no border snapshot'}
          {layers.borders ? ' + modern borders' : ''}
        </button>
      )}
      {year >= 1947 && year < 2020 && layers.borders > 0 && (
        <button className="glass" onClick={() => open('layers')}>
          Modern borders · reference
        </button>
      )}
      {year > lastYear && (
        <button className="glass" onClick={() => open('simulation')}>
          Fictional future · Start scenario
        </button>
      )}
      {layers.people > 0 && (
        <button className="glass" onClick={() => open('layers')}>
          2011 population <span className="heat" /> 64K – 200M
        </button>
      )}
    </div>
  )
}
