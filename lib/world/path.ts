import { B } from './blocks'
import { margin, span, type XYZ } from './generate'
import type { Voxels } from './voxels'
/** Can a resident stand with feet in this cell? Shallow water is allowed, deep water is not. */
export function standable(w: Voxels, x: number, y: number, z: number) {
  if (!w.solid(x, y - 1, z) || w.solid(x, y, z) || w.solid(x, y + 1, z)) return false
  return w.get(x, y + 1, z) !== B.water
}
export function footing(w: Voxels, x: number, z: number, near: number) {
  for (const dy of [0, 1, -1, 2, -2, 3, -3, 4, -4]) if (standable(w, x, near + dy, z)) return near + dy
}
/**
 * A* over standing cells. Residents climb one block, drop two and wade one deep.
 * Returns cell centres from the first move to the goal, or undefined when no route exists.
 */
export function route(w: Voxels, from: XYZ, to: XYZ, limit = 7000, close = 0): XYZ[] | undefined {
  const sx = Math.floor(from.x),
    sz = Math.floor(from.z),
    sy = footing(w, sx, sz, Math.floor(from.y + 0.1))
  if (sy === undefined) return
  const gx = Math.floor(to.x),
    gz = Math.floor(to.z),
    gy = Math.floor(to.y)
  type Node = { x: number; y: number; z: number; g: number; f: number; from?: Node; done?: boolean }
  const id = (x: number, y: number, z: number) => (x * 256 + z) * 64 + y
  const h = (x: number, y: number, z: number) => Math.abs(x - gx) + Math.abs(z - gz) + Math.abs(y - gy) * 0.5
  const first: Node = { x: sx, y: sy, z: sz, g: 0, f: h(sx, sy, sz) }
  const seen = new Map<number, Node>([[id(sx, sy, sz), first]])
  const heap = [first]
  const push = (n: Node) => {
    let i = heap.push(n) - 1
    while (i) {
      const p = (i - 1) >> 1
      if (heap[p].f <= n.f) break
      heap[i] = heap[p]
      i = p
    }
    heap[i] = n
  }
  const pop = () => {
    const top = heap[0],
      n = heap.pop()!
    if (heap.length) {
      let i = 0
      for (;;) {
        let c = i * 2 + 1
        if (c >= heap.length) break
        if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++
        if (heap[c].f >= n.f) break
        heap[i] = heap[c]
        i = c
      }
      heap[i] = n
    }
    return top
  }
  let visited = 0
  while (heap.length && visited++ < limit) {
    const n = pop()
    if (n.done) continue
    n.done = true
    if (Math.abs(n.x - gx) + Math.abs(n.z - gz) <= close && Math.abs(n.y - gy) <= (close ? 2 : 1)) {
      const path: XYZ[] = []
      for (let p: Node | undefined = n; p?.from; p = p.from) path.push({ x: p.x + 0.5, y: p.y, z: p.z + 0.5 })
      return path.reverse()
    }
    for (const [i, k] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = n.x + i,
        z = n.z + k
      if (x < margin || z < margin || x >= span - margin || z >= span - margin) continue
      for (const dy of [0, 1, -1, -2]) {
        const y = n.y + dy
        if (!standable(w, x, y, z)) continue
        if (dy > 0 && w.solid(n.x, n.y + 2, n.z)) continue
        if (dy < 0 && w.solid(x, n.y + 1, z)) continue
        const under = w.get(x, y - 1, z)
        const cost =
          1 +
          Math.abs(dy) * 0.6 +
          (w.get(x, y, z) === B.water ? 4 : 0) -
          (under === B.path || under === B.paving ? 0.3 : 0)
        const key = id(x, y, z),
          old = seen.get(key),
          g = n.g + cost
        if (old && old.g <= g) break
        const next: Node = { x, y, z, g, f: g + h(x, y, z) * 0.7, from: n }
        seen.set(key, next)
        push(next)
        break
      }
    }
  }
}
