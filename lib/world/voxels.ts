import { B, isSolid } from './blocks'
import { at, chunk, height, span, type Generator } from './generate'
export type Edits = Record<string, Record<string, number>>
export const chunkKey = (x: number, z: number) => x + ',' + z
/** Editable blocks over a deterministic base. Edits live in the save and survive chunk unloads. */
export class Voxels {
  private data = new Map<string, Uint8Array>()
  private lastKey = ''
  private last?: Uint8Array
  /** Increases with every edit. Walkers use it to retry blocked routes. */
  revision = 0
  onChange?: (x: number, z: number) => void
  constructor(
    readonly gen: Generator,
    readonly edits: Edits
  ) {}
  chunk(cx: number, cz: number) {
    const key = chunkKey(cx, cz)
    if (key === this.lastKey) return this.last!
    let c = this.data.get(key)
    if (!c) {
      c = this.gen.generate(cx, cz)
      const e = this.edits[key]
      if (e) for (const i in e) c[+i] = e[i]
      this.data.set(key, c)
    }
    this.lastKey = key
    return (this.last = c)
  }
  get(x: number, y: number, z: number) {
    if (y < 0) return B.stone
    if (y >= height) return B.air
    return this.chunk(x >> 4, z >> 4)[at(x & 15, y, z & 15)]
  }
  solid(x: number, y: number, z: number) {
    return isSolid(this.get(x, y, z))
  }
  inside(x: number, y: number, z: number) {
    return x >= 0 && z >= 0 && x < span && z < span && y > 0 && y < height
  }
  set(x: number, y: number, z: number, b: number) {
    if (!this.inside(x, y, z)) return false
    const cx = x >> 4,
      cz = z >> 4,
      c = this.chunk(cx, cz),
      i = at(x & 15, y, z & 15)
    if (c[i] === b) return false
    c[i] = b
    ;(this.edits[chunkKey(cx, cz)] ??= {})[i] = b
    this.revision++
    this.onChange?.(x, z)
    return true
  }
  /** Highest solid block at or below y. */
  ground(x: number, z: number, from = height - 1) {
    let y = from
    while (y > 0 && !this.solid(x, y, z)) y--
    return y
  }
  /** Drops chunk data far from a point. Edits stay in the save data. */
  trim(cx: number, cz: number, radius: number) {
    for (const key of this.data.keys()) {
      const [x, z] = key.split(',').map(Number)
      if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > radius) this.data.delete(key)
    }
    this.lastKey = ''
  }
  get loaded() {
    return this.data.size
  }
}
