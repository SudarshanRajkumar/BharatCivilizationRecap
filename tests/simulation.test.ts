import { it, expect } from 'vitest'
import { apply, start, blocked, type Game } from '../lib/simulation'
const init = (seed = 92) => start('River League', { name: 'Imphal', pos: [93.94, 24.81] }, 1650, seed)
function run(g: Game, n: number) {
  while (n--) g = apply(g, { type: 'step' })
  return g
}
it('reproduces a run even with a JSON save and restore in between', () => {
  const g = init()
  expect(run(g, 15)).toEqual(run(JSON.parse(JSON.stringify(run(g, 7))), 8))
  expect(run(g, 4)).not.toEqual(run(init(35), 4))
  expect(g.turn).toBe(0)
})
it('adheres to chronology and model bounds', () => {
  let g = { ...init(), year: -1 }
  g = run(g, 1)
  expect(g.year).toBe(1)
  g = run(g, 2200)
  expect(g.year).toBe(2100)
  for (const key of ['food', 'health', 'trade', 'water', 'stability', 'influence'] as const) {
    expect(g[key]).toBeGreaterThanOrEqual(0)
    expect(g[key]).toBeLessThanOrEqual(100)
  }
})
it('enforces era, location and budget restrictions', () => {
  const g = init()
  expect(blocked(g, 'rail')).toBeTruthy()
  expect(blocked(g, 'ports')).toBeTruthy()
  expect(blocked({ ...g, year: 1853 }, 'rail')).toBeUndefined()
  expect(blocked({ ...g, treasury: 0 }, 'farm')).toBeTruthy()
  expect(apply(g, { type: 'build', key: 'allied' })).toEqual(g)
})
it('models development, settlement and diplomacy', () => {
  const g = init()
  const food = apply(g, { type: 'build', key: 'farm' })
  expect(run(food, 1).food).toBeGreaterThan(run(g, 1).food)
  const settled = apply(g, { type: 'build', key: 'town', town: { name: 'Mumbai', pos: [72.9, 19] } })
  expect(settled.towns).toHaveLength(2)
  expect(blocked(settled, 'ports')).toBeUndefined()
  const agreement = apply(apply(g, { type: 'build', key: 'trust' }), { type: 'build', key: 'trust' })
  expect(apply(agreement, { type: 'build', key: 'allied' }).allied).toBe(true)
})
