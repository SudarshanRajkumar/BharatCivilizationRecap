import { themes, type ThemePoint } from '../data/themes'
import regions from '../data/regions.json'
import { battles, tenKings, type Battle } from '../data/battles'
import { periods, type Period } from '../data/periods'
import { heritage } from '../data/heritage'
export { regions, battles, periods, heritage }
export const lastYear = 2026
export type Pos = [number, number]
export type Region = (typeof regions)[number]
export type Place = [
  name: string,
  x: number,
  y: number,
  code: string,
  id: number,
  zoom: number,
  capital: number,
]
export type Site = (typeof heritage)[number]
export type Entry = { name: string; pos: Pos; hint: string; keywords?: string } & (
  | { type: 'theme'; point: ThemePoint }
  | { type: 'city'; place: Place }
  | { type: 'state'; region: Region }
  | { type: 'history'; period: Period }
  | { type: 'battle'; battle: Battle }
  | { type: 'heritage'; site: Site }
  | { type: 'river' }
  | { type: 'territory'; date: number }
)
export type Panel =
  | 'overview'
  | 'layers'
  | 'wars'
  | 'sites'
  | 'detail'
  | 'regions'
  | 'sources'
  | 'dates'
  | 'simulation'
  | 'none'
export const byCode = Object.fromEntries(regions.map((r) => [r.code, r]))
export const years = [
  -500, -300, -200, 400, 600, 800, 1000, 1100, 1300, 1500, 1530, 1600, 1650, 1700, 1715, 1800, 1815, 1900,
]
export function snapshot(year: number) {
  if (year < -600 || year > 1946 || (year > -110 && year < 310)) return null
  const y = years.reduce((a, b) => (Math.abs(a - year) <= Math.abs(b - year) ? a : b))
  return Math.abs(y - year) <= 120 ? y : null
}
export const fmt = (y: number) => Math.abs(y) + (y < 0 ? ' BCE' : ' CE')
export const ticks = [-3000, -2000, -1000, 1, 500, 1000, 1500, 1800, 1947, 2100]
export const clampYear = (y: number) => Math.max(-3000, Math.min(2100, Math.round(y))) || 1
export function toSlider(y: number) {
  const i = Math.min(
    ticks.length - 2,
    ticks.findLastIndex((t) => t <= y)
  )
  // 1000 BCE to 1 CE is exactly 1,000 civil years.
  if (i === 2) return 2000 + y + 1000
  return i * 1000 + ((y - ticks[i]) * 1000) / (ticks[i + 1] - ticks[i])
}
export function fromSlider(x: number) {
  const i = Math.min(ticks.length - 2, Math.floor(x / 1000))
  if (i === 2) return clampYear(x - 3000)
  return clampYear(ticks[i] + (ticks[i + 1] - ticks[i]) * (x / 1000 - i))
}
export const eras = [
  [-3000, 'Ancient India'],
  [600, 'Early medieval'],
  [1200, 'Sultanate era'],
  [1526, 'Early modern'],
  [1757, 'Colonial era'],
  [1947, 'Modern India'],
  [2027, 'Fictional future'],
] as const
export const era = (year: number) => eras.findLast(([y]) => y <= year)![1]
export const current = (y: number) => periods.filter((p) => p.start <= y && p.end >= y)
export const stateEntries: Entry[] = regions.map((region) => ({
  name: region.name,
  type: 'state',
  region,
  pos: region.pos as Pos,
  hint: region.kind,
  keywords: region.centers.join(' '),
}))
export const battleEntries: Entry[] = [tenKings, ...battles].map((battle) => ({
  type: 'battle',
  battle,
  name: battle.name,
  pos: battle.pos,
  hint: battle.date + ' · ' + battle.location,
  keywords: [battle.parties, battle.leaders, battle.background, era(battle.year)].join(' '),
}))
export const periodEntries: Entry[] = periods.map((period) => ({
  type: 'history',
  period,
  name: period.name,
  pos: period.pos,
  hint: fmt(period.start) + ' – ' + fmt(period.end),
  keywords: [period.place, period.summary, ...(period.anchors || []).map((a) => a.name)].join(' '),
}))
export const siteEntries: Entry[] = heritage.map((site) => ({
  type: 'heritage',
  site,
  name: site.name,
  pos: site.pos,
  hint: byCode[site.code].name + ' · ' + (site.unesco ? 'UNESCO' : 'Heritage'),
}))
export const cityEntry = (place: Place): Entry => ({
  type: 'city',
  place,
  name: place[0],
  pos: [place[1], place[2]],
  hint: byCode[place[3]].name + ' · ' + (place[6] ? 'Capital / seat' : 'Settlement'),
  keywords: aliases[place[0]],
})
const aliases: Record<string, string> = {
  Mumbai: 'Bombay',
  Bengaluru: 'Bangalore',
  Kolkata: 'Calcutta',
  Chennai: 'Madras',
  'Sri Vijaya Puram': 'Port Blair',
  Kochi: 'Cochin',
  Varanasi: 'Banaras Kashi',
}
export function findEntries(list: Entry[], q: string) {
  const t = q
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (!t) return list
  const terms = t.split(/\s+/)
  const ranked: Entry[][] = [[], [], [], [], []]
  for (const e of list) {
    const n = e.name.toLowerCase(),
      all = n + ' ' + e.hint.toLowerCase() + ' ' + (e.keywords || '').toLowerCase()
    if (terms.every((w) => all.includes(w)))
      ranked[n === t ? 0 : n.startsWith(t) ? 1 : n.includes(t) ? 2 : e.type === 'city' ? 4 : 3].push(e)
  }
  return ranked.flat()
}
// Economic Survey 2023-24 Table 8.7, 2011, thousands. Merged units
// have one shared figure. Never allocate it to either successor separately.
export const population: Record<string, number> = {
  AN: 381,
  AP: 84581,
  TG: 84581,
  AR: 1384,
  AS: 31206,
  BR: 104099,
  CT: 25545,
  CH: 1055,
  DH: 587,
  DL: 16788,
  GA: 1459,
  GJ: 60440,
  HR: 25351,
  HP: 6865,
  JK: 12541,
  LA: 12541,
  JH: 32988,
  KA: 61095,
  KL: 33406,
  LD: 64,
  MP: 72627,
  MH: 112374,
  MN: 2856,
  ML: 2967,
  MZ: 1097,
  NL: 1979,
  OR: 41974,
  PY: 1248,
  PB: 27743,
  RJ: 68548,
  SK: 611,
  TN: 72147,
  TR: 3674,
  UP: 199812,
  UT: 10086,
  WB: 91276,
}
export const popNote = (k: string) =>
  ['AP', 'TG'].includes(k)
    ? 'Undivided Andhra Pradesh'
    : ['LA', 'JK'].includes(k)
      ? 'Jammu & Kashmir including Ladakh'
      : k === 'DH'
        ? 'Combined 2011 territories'
        : '2011 Census'
export const pop = (k: string) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(population[k] * 1000)
export const layerNames = {
  terrain: 'Shaded relief',
  borders: 'Modern borders',
  cities: 'Cities & towns',
  water: 'Rivers & lakes',
  hex: 'Hex grid',
  history: 'Historical regions',
  dynasties: 'Dynasties & empires',
  wars: 'Battles & campaigns',
  sites: 'Cultural heritage',
  people: 'Population · 2011',
  roads: 'Roads',
  rail: 'Railways',
  trade: 'Trade ports',
  agriculture: 'Agriculture',
  ecology: 'Climate & ecology',
  resources: 'Minerals · Odisha',
}
export type Layer = keyof typeof layerNames
export const defaults: Record<Layer, number> = {
  terrain: 100,
  borders: 100,
  cities: 100,
  water: 85,
  hex: 40,
  history: 0,
  dynasties: 0,
  wars: 0,
  sites: 0,
  people: 0,
  roads: 0,
  rail: 0,
  trade: 0,
  agriculture: 0,
  ecology: 0,
  resources: 0,
}
export const routes: Record<string, Pos> = {
  'Northeast India': [93.4, 25.9],
  Lakshadweep: [72.65, 10.65],
  'Andaman & Nicobar': [92.8, 10.35],
}
export const links = {
  map: 'https://www.naturalearthdata.com/about/disputed-boundaries-policy/',
  census:
    'https://indiabudget.gov.in/budget2024-25/economicsurvey/doc/Statistical-Appendix-in-English.pdf#page=185',
  history: 'https://github.com/aourednik/historical-basemaps',
  geo: 'https://www.geonames.org/',
  terrain: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
}

export const themeEntries: Entry[] = themes.map((point) => ({
  type: 'theme',
  point,
  name: point.name,
  pos: point.pos,
  hint: layerNames[point.layer] + ' · Modern locator',
}))
