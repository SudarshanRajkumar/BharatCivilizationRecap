import { useState } from 'react'
import { RotateCcw, Save, FolderOpen, Play, Pause, StepForward } from 'lucide-react'
import { useAtlas } from '../lib/store'
import { fmt } from '../lib/atlas'
import { blocked, indicators, projects, coastal, type Project } from '../lib/simulation'
import { build, leaveGame, loadOrList, nextYear, reset, save, setTax } from '../lib/controller'
import { paths, progress, rank } from '../lib/civilization'
import type { SaveInfo } from '../lib/saves'
import Setup, { SaveList } from './Setup'
import { EnterTown } from './EnterWorld'
export default function Simulation() {
  const { game: g, patch, playing, speed, selected, notice } = useAtlas()
  const [saves, setSaves] = useState<SaveInfo[]>([])
  const town =
    selected?.type === 'city' ? { name: selected.name, pos: selected.pos, id: selected.place[4] } : undefined
  if (!g) return <Setup />
  const { jobs, urban, income, upkeep } = indicators(g)
  const standing = rank(g)
  const metrics = {
    Population: g.population.toLocaleString('en-IN'),
    Treasury: g.treasury,
    Food: g.food,
    Water: g.water,
    Trade: g.trade,
    Stability: g.stability,
    Influence: g.influence,
    Trust: g.trust,
  }
  const secondary = {
    Health: g.health,
    Education: g.learning,
    Technology: g.tech,
    Roads: g.roads,
    Industry: g.industry,
    Woodland: g.forest,
    Farming: g.farm,
    Defence: g.defence,
    Jobs: jobs,
    Urbanization: urban,
    Ports: g.ports,
    'Rail links': g.rail,
    ...(g.culture ? { Culture: g.culture } : {}),
    ...(g.routes ? { 'Trade routes': g.routes } : {}),
    ...(g.energy ? { 'Clean energy': g.energy } : {}),
    ...(g.climate ? { 'Climate works': g.climate } : {}),
  }
  const stats = (obj: Record<string, number | string>) => (
    <div className="metrics">
      {Object.entries(obj).map(([n, v]) => (
        <div key={n}>
          {n}
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
  return (
    <>
      <div className="eyebrow">
        Fictional · {fmt(g.year)} · Turn {g.turn}
      </div>
      <h2>{g.name}</h2>
      <div className="row">
        <button className="action" disabled={g.year >= 2100} onClick={() => patch({ playing: !playing })}>
          {playing ? <Pause /> : <Play />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button className="action" disabled={g.year >= 2100} onClick={() => nextYear()}>
          <StepForward />
          Next year
        </button>
        <button className="action" onClick={() => patch({ speed: speed === 4 ? 1 : speed * 2 })}>
          {speed}×
        </button>
      </div>
      <p role="status" className="note">
        {notice || g.log[0]}
      </p>
      <div className="row">
        <button className="action" onClick={() => save()}>
          <Save />
          Save
        </button>
        <button className="action" onClick={async () => setSaves(await loadOrList())}>
          <FolderOpen />
          Load
        </button>
        <button className="action" onClick={reset}>
          <RotateCcw />
          Reset
        </button>
      </div>
      {saves.length > 0 && <SaveList list={saves} onPick={() => setSaves([])} />}
      <EnterTown />
      {stats(metrics)}
      <details>
        <summary>Society & resources</summary>
        {stats(secondary)}
        <p>
          Net migration {g.migration}.{' '}
          {g.allied ? 'Allied with the neighbouring league.' : 'No formal alliance.'}
        </p>
      </details>
      <details>
        <summary>{standing.name} · paths to prosperity</summary>
        <p>
          {standing.next
            ? 'Next: ' + standing.next.name + '. ' + standing.next.need + '.'
            : 'You hold the highest standing in this game.'}
        </p>
        <Paths />
      </details>
      <h3>Tax rate · {g.tax}%</h3>
      <input
        aria-label="Tax rate"
        type="range"
        min="4"
        max="30"
        value={g.tax}
        onChange={(e) => setTax(+e.target.value)}
      />
      <p>
        Income {income} · Upkeep {upkeep} per year
      </p>
      <h3>Settlements · {g.towns.length}</h3>
      <div className="chips">
        {g.towns.map((t) => (
          <button key={t.name} onClick={() => patch({ focus: { pos: t.pos, zoom: 6 } })}>
            {t.name}
          </button>
        ))}
      </div>
      <p>{town ? 'Selected ' + town.name : 'Search or select a city to settle it.'}</p>
      <h3>Projects & policy</h3>
      {(Object.keys(projects) as Project[])
        .sort((a, b) => Number(b === 'town') - Number(a === 'town'))
        .map((k) => {
          const [name, cost, effect] = projects[k],
            reason = blocked(g, k, town)
          return (
            <button className="listrow" key={k} disabled={!!reason} onClick={() => build(k, town)}>
              <span>
                <b>{name}</b>
                <small>{reason || effect}</small>
              </span>
              <b>{cost}</b>
            </button>
          )
        })}
      <details>
        <summary>How the model works</summary>
        <p>
          Seed {g.seed}. Each year, rainfall, farms, industry and woodland change water supply. Food depends
          on water, farms, technology, trade and demand. Welfare drives births and migration. Higher taxes
          increase revenue but reduce stability.
        </p>
        <p>
          Indices range from 0 to 100. Circles show fictional influence and connections represent domestic
          trade. Ports are available at {coastal.join(', ')}.
        </p>
      </details>
      <h3>Turn log</h3>
      {g.log.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      <button className="action" onClick={() => leaveGame()}>
        Exit to historical replay
      </button>
    </>
  )
}
/** Four ways to do well, each read directly from the annual indices. */
export function Paths() {
  const g = useAtlas((s) => s.game)
  if (!g) return null
  return (
    <div className="paths4">
      {paths.map((p) => (
        <div key={p.name}>
          <span>
            {p.name}
            <b>{progress(g, p.goals)}%</b>
          </span>
          <i style={{ width: progress(g, p.goals) + '%' }} />
          <small>{p.goals.map(([l, v, t]) => l + ' ' + Math.round(v(g)) + '/' + t).join(' · ')}</small>
        </div>
      ))}
    </div>
  )
}
