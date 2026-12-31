import { create } from 'zustand'
import {
  defaults,
  lastYear,
  clampYear,
  type Entry,
  type Layer,
  type Panel,
  type Pos,
  type Place,
} from './atlas'
import type { Game } from './simulation'
import type { Kit, WorldState } from './world/state'
/** Local progress for one game. The session edits it in place, so it is never compared by value. */
export type Campaign = { id: string; kit: Kit; worlds: Record<string, WorldState>; savedAt?: number }
export type Ask = {
  title: string
  body: string
  options: { label: string; danger?: boolean; run?: () => unknown }[]
}
type Atlas = {
  panel: Panel
  year: number
  compare?: number
  speed: number
  playing: boolean
  light: boolean
  layers: typeof defaults
  selected?: Entry
  focus?: { pos?: Pos; bounds?: number[]; zoom?: number; home?: boolean }
  places: Place[]
  waterways: Entry[]
  game?: Game
  /** The atlas and the walkable world share one page. Only one of them owns input at a time. */
  view: 'atlas' | 'world'
  campaign?: Campaign
  /** Settlement being visited, by GeoNames ID. */
  worldId?: number
  /** A city picked with Enter World before a game exists. */
  pending?: Place
  /** Set while a world is being prepared. */
  entering?: string
  /** Changes since the last completed save. */
  dirty: boolean
  notice: string
  ask?: Ask
  /** The exact game states around the most recent annual step. */
  lastYearReport?: { before: Game; after: Game }
  warRange: string
  patch: (p: Partial<Atlas>) => void
  open: (panel: Panel) => void
  choose: (entry: Entry, fly?: boolean) => void
  date: (y: number, run?: boolean) => void
  layer: (k: Layer, value?: number) => void
}
export const useAtlas = create<Atlas>((set, get) => ({
  year: lastYear,
  speed: 1,
  panel: 'overview',
  playing: false,
  light: false,
  layers: defaults,
  places: [],
  waterways: [],
  warRange: 'All eras',
  view: 'atlas',
  dirty: false,
  notice: '',
  patch: (p) => set(p),
  open: (panel) =>
    set((s) => ({
      panel,
      playing: s.game && panel !== 'simulation' ? false : s.playing,
      selected: panel === 'detail' ? s.selected : undefined,
      pending: panel === 'simulation' ? s.pending : undefined,
    })),
  layer: (k, v) => set(({ layers }) => ({ layers: { ...layers, [k]: v ?? (layers[k] ? 0 : 100) } })),
  date: (year, run = false) =>
    set((s) => {
      const y = clampYear(year),
        old = y < 1947,
        change = old !== s.year < 1947
      return {
        year: y,
        playing: run,
        selected: undefined,
        panel: s.panel === 'detail' ? 'overview' : s.panel,
        layers: change
          ? {
              ...s.layers,
              history: old ? 62 : 0,
              dynasties: old ? 100 : 0,
              borders: old ? 0 : 100,
              cities: old ? 0 : 100,
              people: 0,
              roads: 0,
              rail: 0,
              trade: 0,
              ecology: 0,
              agriculture: 0,
              resources: 0,
            }
          : s.layers,
      }
    }),
  choose: (e, fly = true) => {
    const s = get()
    if (s.game) {
      if (e.type === 'city')
        set({ selected: e, panel: 'simulation', focus: fly ? { pos: e.pos, zoom: 6 } : s.focus })
      return
    }
    if (e.type === 'battle' && e.battle.year) s.date(e.battle.year)
    if (e.type === 'history' && (s.year < e.period.start || s.year > e.period.end)) s.date(e.period.start)
    const route = e.type === 'battle' && e.battle.route
    let bounds = e.type === 'state' ? e.region.bounds : undefined
    if (route)
      bounds = [
        Math.min(...route.map((a) => a[0])),
        Math.min(...route.map((a) => a[1])),
        Math.max(...route.map((a) => a[0])),
        Math.max(...route.map((a) => a[1])),
      ]
    if (e.type === 'battle') {
      s.layer('wars', 100)
      set({ warRange: 'All eras' })
    }
    if (e.type === 'heritage') s.layer('sites', 100)
    if (e.type === 'theme') s.layer(e.point.layer, 100)
    if (e.type === 'river') s.layer('water', 100)
    if (e.type === 'history') s.layer('dynasties', 100)
    set({
      selected: e,
      panel: 'detail',
      pending: undefined,
      playing: false,
      focus: fly
        ? {
            pos: e.pos,
            bounds,
            zoom: e.type === 'city' ? 8.3 : e.type === 'heritage' ? 9 : e.type === 'battle' ? 6.7 : 5.5,
          }
        : s.focus,
    })
  },
}))
