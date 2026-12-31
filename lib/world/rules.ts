import { B } from './blocks'
import type { Project, Game } from '../simulation'
// Adjustable local rules. Everything a balance pass would touch lives in this file.
export const items = {
  wood: ['Timber', B.log],
  stone: ['Stone', B.cobble],
  soil: ['Soil', B.soil],
  clay: ['Clay', B.clay],
  sand: ['Sand', B.sand],
  fibre: ['Plant fibre', 0],
  bamboo: ['Bamboo', B.bamboo],
  plank: ['Timber boards', B.plank],
  thatch: ['Thatch', B.thatch],
  brick: ['Bricks', B.brick],
  lantern: ['Lantern', B.lantern],
  offcut: ['Building scraps', B.offcut],
  paving: ['Paving stone', B.paving],
  rice: ['Rice', 0],
  millet: ['Millet', 0],
  meal: ['Cooked meal', 0],
  hoe: ['Hoe', 0],
  axe: ['Stone axe', 0],
  pick: ['Stone pick', 0],
  shelterKit: ['Shelter kit', 0],
} as const
export type Item = keyof typeof items
export type Bill = Partial<Record<Item, number>>
export const itemName = (k: Item) => items[k][0]
export const itemBlock = (k: Item) => items[k][1]
export const durability: Partial<Record<Item, number>> = { hoe: 90, axe: 120, pick: 120 }
export const stackLimit = (k: Item) => (durability[k] ? 1 : k === 'shelterKit' ? 4 : 64)
export const hotbarSize = 9
export const bagSize = 27
export const reach = 5
export const toolSpeed = 3.2

export type Recipe = { id: string; makes: Item; count: number; needs: Bill; note: string }
export const recipes: Recipe[] = [
  {
    id: 'hoe',
    makes: 'hoe',
    count: 1,
    needs: { wood: 2, stone: 1 },
    note: 'Tills a farm plot beside water.',
  },
  { id: 'shelterKit', makes: 'shelterKit', count: 1, needs: { wood: 4 }, note: 'Raises your first shelter.' },
  {
    id: 'plank',
    makes: 'plank',
    count: 2,
    needs: { wood: 1 },
    note: 'Boards for homes, stalls and bridges.',
  },
  {
    id: 'axe',
    makes: 'axe',
    count: 1,
    needs: { wood: 1, stone: 2 },
    note: 'Cuts timber three times faster.',
  },
  {
    id: 'pick',
    makes: 'pick',
    count: 1,
    needs: { wood: 2, stone: 2 },
    note: 'Breaks stone three times faster.',
  },
  { id: 'thatch', makes: 'thatch', count: 2, needs: { fibre: 3 }, note: 'Roofing from grass and leaves.' },
  { id: 'paving', makes: 'paving', count: 2, needs: { stone: 2 }, note: 'Dry footing for roads and yards.' },
  { id: 'lantern', makes: 'lantern', count: 1, needs: { bamboo: 1, fibre: 2 }, note: 'Lights a dark path.' },
  {
    id: 'brick',
    makes: 'brick',
    count: 2,
    needs: { clay: 2, wood: 1 },
    note: 'Fired clay for lasting walls.',
  },
  {
    id: 'brickOffcut',
    makes: 'brick',
    count: 2,
    needs: { clay: 2, offcut: 3 },
    note: 'Fires the kiln with scraps in place of timber.',
  },
  { id: 'meal', makes: 'meal', count: 1, needs: { rice: 2 }, note: 'Restores hunger under survival rules.' },
  {
    id: 'mealMillet',
    makes: 'meal',
    count: 1,
    needs: { millet: 2 },
    note: 'Millet flatbread. Restores hunger.',
  },
]

export const farmRules = {
  size: 3,
  /** Horizontal distance from the plot edge to open water. */
  water: 5,
  /** Hoe wear for tilling one plot. */
  wear: 9,
  /** Local seconds from planting to a ripe crop. */
  grow: 48,
  /** Seconds a farmer needs for one cell. */
  labour: 1.1,
}
export const dayLength = 900
export const startHour = 7.5
export const maxResidents = 12
export const storeBase = 60

export type Role = 'farmer' | 'builder' | 'gatherer' | 'merchant' | 'teacher' | 'healer' | 'guard'
export const roles: Record<Role, [name: string, summary: string]> = {
  farmer: ['Farmer', 'Plants and harvests an assigned plot'],
  builder: ['Builder', 'Raises planned buildings, stage by stage'],
  gatherer: ['Gatherer', 'Brings timber and fibre to the village store'],
  merchant: ['Merchant', 'Trades surplus from a market stall'],
  teacher: ['Teacher', 'Runs lessons at the school'],
  healer: ['Healer', 'Keeps the care house'],
  guard: ['Guard', 'Walks the settlement edge'],
}
export type BuildingKind =
  | 'shelter'
  | 'home'
  | 'store'
  | 'well'
  | 'road'
  | 'bridge'
  | 'grove'
  | 'workshop'
  | 'market'
  | 'school'
  | 'care'
  | 'watch'
  | 'gate'
  | 'study'
  | 'hall'
  | 'halt'
  | 'solar'
export type BuildingRule = {
  name: string
  summary: string
  size: [w: number, d: number]
  needs: Bill
  /** The civilization project confirmed with this building. Without one it is a physical structure only. */
  project?: Project
  housing?: number
  store?: number
  work?: Role
  year?: number
  tech?: number
}
export const buildings: Record<BuildingKind, BuildingRule> = {
  shelter: {
    name: 'First shelter',
    summary: 'A thatched timber hut. Sleeps two.',
    size: [5, 5],
    needs: { shelterKit: 1 },
    housing: 2,
  },
  home: {
    name: 'Family home',
    summary: 'A gabled house on an earthen plinth. Sleeps three.',
    size: [7, 5],
    needs: { wood: 8, thatch: 6, stone: 4 },
    housing: 3,
  },
  store: {
    name: 'Granary',
    summary: 'Raised on posts. Village store +80.',
    size: [5, 5],
    needs: { wood: 6, thatch: 4 },
    store: 80,
  },
  well: {
    name: 'Village well',
    summary: 'Stone-lined drinking water.',
    size: [3, 3],
    needs: { stone: 8, wood: 2 },
    project: 'water',
  },
  road: {
    name: 'Paved lane',
    summary: 'Dry stone underfoot. Turn it with R.',
    size: [3, 9],
    needs: { paving: 6 },
    project: 'roads',
  },
  bridge: {
    name: 'Timber bridge',
    summary: 'Spans the channel between two banks.',
    size: [3, 13],
    needs: { plank: 10 },
  },
  grove: {
    name: 'Village grove',
    summary: 'Saplings planted on open ground.',
    size: [7, 7],
    needs: { fibre: 6 },
    project: 'forest',
  },
  workshop: {
    name: 'Workshop',
    summary: 'A brick hearth and benches.',
    size: [7, 5],
    needs: { wood: 6, brick: 6 },
    project: 'industry',
    work: 'builder',
    tech: 10,
  },
  market: {
    name: 'Market stall',
    summary: 'Woven awnings over an open floor. A merchant can trade here.',
    size: [7, 5],
    needs: { plank: 8, fibre: 6 },
    project: 'trade',
    work: 'merchant',
  },
  school: {
    name: 'School',
    summary: 'A long room with a shaded porch.',
    size: [9, 5],
    needs: { plank: 10, thatch: 8, stone: 4 },
    project: 'learning',
    work: 'teacher',
  },
  care: {
    name: 'Care house',
    summary: 'A plastered clinic with a herb bed.',
    size: [7, 5],
    needs: { plank: 6, clay: 8, thatch: 6 },
    project: 'health',
    work: 'healer',
  },
  watch: {
    name: 'Watch post',
    summary: 'A stone base and timber lookout.',
    size: [3, 3],
    needs: { stone: 10, wood: 6 },
    project: 'defence',
    work: 'guard',
  },
  gate: {
    name: 'Palisade gate',
    summary: 'A timber gateway with a stretch of palisade on each side.',
    size: [11, 3],
    needs: { wood: 10, stone: 4 },
  },
  study: {
    name: 'Study hall',
    summary: 'A brick hall for makers and scholars.',
    size: [7, 7],
    needs: { brick: 12, plank: 8 },
    project: 'tech',
    work: 'teacher',
    tech: 12,
  },
  hall: {
    name: 'Guest hall',
    summary: 'Receives envoys from neighbouring towns.',
    size: [9, 7],
    needs: { wood: 12, thatch: 10, stone: 6 },
    project: 'trust',
  },
  halt: {
    name: 'Railway halt',
    summary: 'A platform and a short line of track.',
    size: [11, 5],
    needs: { stone: 16, plank: 10 },
    project: 'rail',
    year: 1853,
  },
  solar: {
    name: 'Solar court',
    summary: 'Panels on timber frames. A design for a fictional future.',
    size: [7, 5],
    needs: { brick: 8, stone: 6 },
    project: 'energy',
    year: 2010,
    tech: 45,
  },
}
export function locked(k: BuildingKind, g: Pick<Game, 'year' | 'tech'>) {
  const r = buildings[k]
  if (r.year && g.year < r.year) return 'Available from ' + r.year
  if (r.tech && g.tech < r.tech) return 'Needs technology ' + r.tech + '. Now ' + g.tech
}
/** Merchant barter. Better trade standing improves the return. */
export const barter: { give: Bill; get: Bill }[] = [
  { give: { rice: 6 }, get: { brick: 4 } },
  { give: { rice: 4 }, get: { thatch: 6 } },
  { give: { millet: 5 }, get: { brick: 4 } },
  { give: { wood: 6 }, get: { stone: 6 } },
  { give: { bamboo: 4 }, get: { lantern: 2 } },
  { give: { clay: 6 }, get: { rice: 3 } },
]
export const barterBonus = (trade: number) => (trade >= 60 ? 1.5 : trade >= 30 ? 1.25 : 1)
/** The last recorded rainfall, read from the annual log so no simulation field is added. */
export function season(g?: Pick<Game, 'log'>): 'dry' | 'wet' | 'normal' {
  const line = g?.log.find((l) => /^(Dry|Wet|Normal)/.test(l)) || ''
  return line.startsWith('Dry') ? 'dry' : line.startsWith('Wet') ? 'wet' : 'normal'
}
export const growth = { dry: 0.6, normal: 1, wet: 1.2 }
