import type { Game } from './simulation'
// Readings of the existing annual game. Nothing here changes it.
export const ranks: [name: string, test: (g: Game) => boolean, need: string][] = [
  ['Settlement', () => true, ''],
  ['Growing town', (g) => g.population >= 12500 && g.farm >= 55, 'Population 12,500 and farming 55'],
  ['Chartered city', (g) => g.towns.length >= 2 && g.trade >= 25, 'Two towns and trade 25'],
  [
    'Regional kingdom',
    (g) => g.towns.length >= 3 && g.influence >= 45 && g.stability >= 50,
    'Three towns, influence 45 and stability 50',
  ],
  [
    'Connected realm',
    (g) => g.towns.length >= 4 && g.roads >= 60 && g.trade >= 55,
    'Four towns, roads 60 and trade 55',
  ],
  [
    'Industrial commonwealth',
    (g) => g.towns.length >= 5 && g.industry >= 60 && g.tech >= 45,
    'Five towns, production 60 and technology 45',
  ],
  [
    'Future commonwealth',
    (g) => g.year >= 2010 && g.tech >= 70 && g.health >= 70 && g.forest >= 45,
    'From 2010 with technology 70, health 70 and woodland 45',
  ],
]
/** The highest rank reached with every earlier one still held. */
export function rank(g: Game) {
  let i = 0
  while (i + 1 < ranks.length && ranks[i + 1][1](g)) i++
  return {
    level: i,
    name: ranks[i][0],
    next: ranks[i + 1] && { name: ranks[i + 1][0], need: ranks[i + 1][2] },
  }
}
type Goal = [label: string, value: (g: Game) => number, target: number]
export const paths: { name: string; summary: string; goals: Goal[] }[] = [
  {
    name: 'Food security',
    summary: 'Water, farms and restored woodland',
    goals: [
      ['Food', (g) => g.food, 70],
      ['Water', (g) => g.water, 65],
      ['Woodland', (g) => g.forest, 50],
    ],
  },
  {
    name: 'Learning',
    summary: 'Schools, research and culture',
    goals: [
      ['Education', (g) => g.learning, 75],
      ['Technology', (g) => g.tech, 65],
      ['Culture', (g) => g.culture ?? 0, 48],
    ],
  },
  {
    name: 'Trade',
    summary: 'Roads, markets and trusted neighbours',
    goals: [
      ['Trade', (g) => g.trade, 75],
      ['Roads', (g) => g.roads, 60],
      ['Trust', (g) => g.trust, 65],
    ],
  },
  {
    name: 'Wellbeing',
    summary: 'Care, work and a stable society',
    goals: [
      ['Health', (g) => g.health, 75],
      ['Stability', (g) => g.stability, 72],
      ['Food', (g) => g.food, 60],
    ],
  },
]
export const progress = (g: Game, goals: Goal[]) =>
  Math.round((goals.reduce((n, [, v, t]) => n + Math.min(1, v(g) / t), 0) / goals.length) * 100)
/** Lines that changed between two real game states. */
export function changes(a: Game, b: Game) {
  const rows: [string, number, number][] = [
    ['Population', a.population, b.population],
    ['Treasury', a.treasury, b.treasury],
    ['Food', a.food, b.food],
    ['Water', a.water, b.water],
    ['Farming', a.farm, b.farm],
    ['Woodland', a.forest, b.forest],
    ['Health', a.health, b.health],
    ['Education', a.learning, b.learning],
    ['Technology', a.tech, b.tech],
    ['Production', a.industry, b.industry],
    ['Roads', a.roads, b.roads],
    ['Trade', a.trade, b.trade],
    ['Trust', a.trust, b.trust],
    ['Defence', a.defence, b.defence],
    ['Stability', a.stability, b.stability],
    ['Influence', a.influence, b.influence],
    ['Culture', a.culture ?? 0, b.culture ?? 0],
  ]
  return rows.filter((r) => r[1] !== r[2])
}
