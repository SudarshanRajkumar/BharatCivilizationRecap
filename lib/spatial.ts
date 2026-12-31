import type { Place, Pos } from './atlas'
// Geographic buckets avoid projecting every settlement on each camera frame.
// Preserve the original popularity rank so collision resolution stays stable.
const cache = new WeakMap<Place[], Map<number, number[]>>()
function index(rows: Place[]) {
  let grid = cache.get(rows)
  if (grid) return grid
  grid = new Map()
  rows.forEach((p, i) => {
    const key = Math.floor(p[1]) * 180 + Math.floor(p[2])
    const bucket = grid!.get(key)
    if (bucket) bucket.push(i)
    else grid!.set(key, [i])
  })
  cache.set(rows, grid)
  return grid
}
export function inView(rows: Place[], bounds?: [Pos, Pos]) {
  if (!bounds) return rows
  const [[west, south], [east, north]] = bounds
  if (east - west > 20 || east <= west) return rows
  const grid = index(rows),
    ids: number[] = []
  for (let x = Math.floor(west) - 1; x <= east + 1; x++)
    for (let y = Math.floor(south) - 1; y <= north + 1; y++) {
      const found = grid.get(x * 180 + y)
      if (found) ids.push(...found)
    }
  return ids.sort((a, b) => a - b).map((i) => rows[i])
}
