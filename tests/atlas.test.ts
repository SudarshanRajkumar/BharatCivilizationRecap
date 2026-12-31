import { describe, expect, it, vi } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import {
  periods,
  battles,
  battleEntries,
  regions,
  findEntries,
  population,
  years,
  snapshot,
  fromSlider,
  toSlider,
  current,
  heritage,
  type Place,
  type Pos,
} from '../lib/atlas'
import { basemap } from '../lib/style'
import { useAtlas } from '../lib/store'
import { tenKings } from '../data/battles'
import { themes } from '../data/themes'
const read = (key: string) => JSON.parse(readFileSync('public/' + key + '.json', 'utf8'))
const places = read('geo/places') as Place[]
describe('local geographic data', () => {
  it('maps all 28 states and 8 union territories to actual geometry and demographic keys', () => {
    const states = read('geo/states')
    expect(regions.filter((x) => x.kind === 'State')).toHaveLength(28)
    expect(regions.filter((x) => x.kind === 'Union territory')).toHaveLength(8)
    expect(states.features).toHaveLength(36)
    expect(new Set(regions.map((r) => r.code)).size).toBe(36)
    for (const r of regions) {
      const f = states.features.find((s: { properties: { code: string } }) => s.properties.code === r.code)
      expect(f, r.name).toBeTruthy()
      expect(booleanPointInPolygon(r.pos, f), r.name).toBe(true)
      expect(r.centers.length).toBeGreaterThan(0)
      expect(population[r.code]).toBeGreaterThan(0)
    }
  })
  it('has settlement coverage and unique GeoNames IDs', () => {
    expect(places.length).toBeGreaterThan(5000)
    expect(new Set(places.map((p) => p[4])).size).toBe(places.length)
    for (const n of [
      'Imphal',
      'Moirang',
      'Kohima',
      'Shillong',
      'Guwahati',
      'Aizawl',
      'Agartala',
      'Gangtok',
      'Itanagar',
      'Kavaratti',
      'Sri Vijaya Puram',
    ])
      expect(
        places.some((a) => a[0] === n),
        n
      ).toBe(true)
    expect(places.every((p) => regions.some((r) => r.code === p[3]))).toBe(true)
  })
  it('includes all major named rivers', () => {
    const names = read('geo/waterways').map((v: string[]) => v[0])
    for (const name of [
      'Indus',
      'Ganga',
      'Brahmaputra',
      'Godavari',
      'Krishna',
      'Narmada',
      'Kaveri',
      'Yamuna',
    ])
      expect(names).toContain(name)
  })
  it('uses complete raster coverage and accessible historical extracts', () => {
    for (let z = 4; z <= 6; z++)
      for (let x = 36 * 2 ** (z - 6); x < 56 * 2 ** (z - 6); x++)
        for (let y = 20 * 2 ** (z - 6); y < 36 * 2 ** (z - 6); y++)
          expect(existsSync('public/terrain/' + z + '/' + x + '/' + y + '.webp')).toBe(true)
    for (const y of years) {
      expect(snapshot(y)).toBe(y)
      expect(read('history/' + y).features.length).toBeGreaterThan(0)
    }
  })
  it('validates the MapLibre style before rendering', () => {
    vi.stubGlobal('location', { origin: 'http://localhost' })
    expect(validateStyleMin(basemap()).map((e) => e.message)).toEqual([])
    vi.unstubAllGlobals()
  })
})
describe('historical integrity', () => {
  it('round-trips civil years and keeps snapshots out of unrepresented dates', () => {
    const errors = []
    for (let y = -3000; y <= 2100; y++)
      if (y !== 0 && (fromSlider(Math.round(toSlider(y))) !== y || (y <= 2026 && !current(y).length)))
        errors.push(y)
    expect(errors).toEqual([])
    expect(snapshot(2026)).toBeNull()
    expect(snapshot(-1000)).toBeNull()
  })
  it('keeps undated tradition out of playback', () => {
    expect(tenKings.year).toBe(0)
    expect(tenKings.kind).toBe('tradition')
    expect(battles.every((b, i) => b.year && (!i || b.year >= battles[i - 1].year))).toBe(true)
  })
  it('requires attribution, limits, valid anchors and route notes', () => {
    const position = (p: Pos) => p[0] > 58 && p[0] < 105 && p[1] > 4 && p[1] < 39
    for (const b of [...battles, tenKings]) {
      expect(b.sources.length).toBeGreaterThan(0)
      expect(b.confidence && b.caveat).toBeTruthy()
      for (const [, url] of b.sources) expect(new URL(url).protocol).toMatch(/^https?:$/)
      if (b.route) expect(b.routeNote && b.route.length >= 2 && b.route.every(position)).toBe(true)
    }
    for (const p of periods)
      expect(p.start <= p.end && p.start !== 0 && p.end !== 0 && p.source[1] && p.uncertainty).toBeTruthy()
    for (const a of [...periods, ...battles, ...heritage, ...themes])
      expect(position(a.pos), a.name).toBe(true)
  })
  it('finds shared locations, commanders and dates', () => {
    expect(findEntries(battleEntries, 'Panipat').filter((b) => b.name.includes('Panipat'))).toHaveLength(3)
    expect(findEntries(battleEntries, 'Slim 1944').map((b) => b.name)).toContain('Battle of Imphal')
  })
  it('switches off modern administrative boundaries for ancient playback', () => {
    const s = useAtlas.getState()
    s.date(-300)
    expect(useAtlas.getState().layers.borders).toEqual(0)
    expect(useAtlas.getState().layers.history).toBeGreaterThan(0)
    s.date(2026)
    expect(useAtlas.getState().layers.history).toBe(0)
  })
})
