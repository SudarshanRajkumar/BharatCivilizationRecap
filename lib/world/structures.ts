import { B } from './blocks'
import { buildings, type BuildingKind } from './rules'
import type { Profile } from './places'
/** Local block: x and z inside the footprint, y counted from the ground surface block (0). */
export type Piece = { x: number; y: number; z: number; b: number; stage: number }
export type Template = { pieces: Piece[]; w: number; d: number; door: { x: number; z: number } }
type Style = {
  wall: number
  low?: number
  floor?: number
  roof?: number
  tall?: number
  horns?: boolean
  windows?: boolean
}

const cache = new Map<string, Template>()
/** Original building shapes. Regional details are loosely inspired and do not copy a real structure. */
export function template(kind: BuildingKind, profile: Profile = 'valley'): Template {
  const key = kind + ':' + (profile === 'ridge')
  let t = cache.get(key)
  if (!t) cache.set(key, (t = make(kind, profile)))
  return t
}
function make(kind: BuildingKind, profile: Profile): Template {
  const [w, d] = buildings[kind].size,
    mid = w >> 1
  const cells = new Map<string, Piece>()
  const put = (x: number, y: number, z: number, b: number, stage: number) => {
    const k = x + ',' + y + ',' + z
    if (b === B.air) cells.delete(k)
    else cells.set(k, { x, y, z, b, stage })
  }
  const box = (x0: number, x1: number, y: number, z0: number, z1: number, b: number, stage: number) => {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) put(x, y, z, b, stage)
  }
  /** Gabled house with its ridge along x and a door in the middle of the front. */
  function house(x0: number, x1: number, z0: number, z1: number, s: Style) {
    const tall = s.tall ?? 3,
      depth = z1 - z0 + 1
    box(x0, x1, 0, z0, z1, s.floor ?? B.path, 0)
    for (let y = 1; y <= tall; y++)
      for (let x = x0; x <= x1; x++)
        for (let z = z0; z <= z1; z++) {
          if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue
          const corner = (x === x0 || x === x1) && (z === z0 || z === z1)
          put(x, y, z, corner ? B.post : y === 1 && s.low ? s.low : s.wall, 1)
        }
    const m = (x0 + x1) >> 1
    put(m, 1, z1, B.air, 1)
    put(m, 2, z1, B.air, 1)
    if (s.windows !== false) for (const x of [x0, x1]) put(x, 2, (z0 + z1) >> 1, B.air, 1)
    const roof = s.roof ?? B.thatch
    for (let k = 0; k <= depth >> 1; k++) {
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        put(x, tall + k, z0 - 1 + k, roof, 2)
        put(x, tall + k, z1 + 1 - k, roof, 2)
      }
      if (k) for (const x of [x0, x1]) for (let z = z0 + k; z <= z1 - k; z++) put(x, tall + k, z, s.wall, 1)
    }
    const top = tall + (depth >> 1) + 1,
      zc = (z0 + z1) >> 1
    for (let x = x0 - 1; x <= x1 + 1; x++) put(x, top, zc, roof, 2)
    if (s.horns)
      for (const x of [x0 - 1, x1 + 1]) {
        put(x, top, zc - 1, B.post, 2)
        put(x, top, zc + 1, B.post, 2)
        put(x, top + 1, zc - 2, B.post, 2)
        put(x, top + 1, zc + 2, B.post, 2)
      }
  }
  const horns = profile === 'ridge'
  switch (kind) {
    case 'shelter':
      house(0, 4, 0, 4, { wall: B.weave, tall: 3 })
      put(3, 1, 1, B.thatch, 1)
      break
    case 'home':
      house(0, 6, 0, 4, { wall: B.plank, low: B.cobble, horns })
      put(1, 1, 1, B.thatch, 1)
      put(5, 2, 1, B.lantern, 1)
      break
    case 'store':
      for (const [x, z] of [
        [0, 0],
        [4, 0],
        [0, 4],
        [4, 4],
        [2, 0],
        [2, 4],
      ])
        for (let y = 1; y < 3; y++) put(x, y, z, B.post, 0)
      box(0, 4, 3, 0, 4, B.plank, 0)
      for (let y = 4; y < 6; y++)
        for (let x = 0; x < 5; x++)
          for (let z = 0; z < 5; z++) if (!x || !z || x === 4 || z === 4) put(x, y, z, B.weave, 1)
      for (let k = 0; k < 4; k++)
        for (let x = -1; x < 6; x++) for (const z of [-1 + k, 5 - k]) put(x, 6 + k, z, B.thatch, 2)
      break
    case 'well':
      for (let x = 0; x < 3; x++)
        for (let z = 0; z < 3; z++) if (x !== 1 || z !== 1) put(x, 1, z, B.cobble, 0)
      put(1, 0, 1, B.water, 0)
      for (const x of [0, 2]) for (let y = 2; y < 4; y++) put(x, y, 1, B.post, 1)
      box(-1, 3, 4, 0, 2, B.thatch, 2)
      break
    case 'grove':
      for (const [x, z, h] of [
        [1, 1, 3],
        [5, 1, 4],
        [3, 3, 4],
        [1, 5, 4],
        [5, 5, 3],
      ]) {
        for (let y = 1; y <= h; y++) put(x, y, z, B.log, 0)
        for (let i = -1; i < 2; i++)
          for (let j = -1; j < 2; j++) {
            if (i || j) put(x + i, h, z + j, B.leaves, 1)
            put(x + i, h + 1, z + j, B.leaves, 2)
          }
      }
      for (const [x, z] of [
        [3, 1],
        [1, 3],
        [5, 3],
        [3, 5],
      ])
        put(x, 1, z, B.flower, 0)
      break
    case 'workshop':
      house(0, 6, 0, 4, { wall: B.brick, floor: B.paving, windows: true })
      put(1, 1, 1, B.cobble, 1)
      put(1, 2, 1, B.lantern, 1)
      put(5, 1, 1, B.plank, 1)
      for (let y = 1; y < 8; y++) put(0, y, 1, B.brick, 1)
      break
    case 'market':
      box(0, 6, 0, 0, 4, B.paving, 0)
      for (const x of [0, 3, 6]) for (const z of [0, 4]) for (let y = 1; y < 4; y++) put(x, y, z, B.post, 1)
      for (let x = 0; x < 7; x++) if (x !== 3) put(x, 1, 2, B.plank, 1)
      for (let x = -1; x < 8; x++)
        for (let z = -1; z < 6; z++) put(x, z === 2 ? 5 : 4, z, (x + 1) % 4 < 2 ? B.cloth : B.thatch, 2)
      put(3, 3, 2, B.air, 1)
      break
    case 'school':
      house(0, 8, 0, 3, { wall: B.plank, low: B.cobble })
      box(0, 8, 0, 4, 4, B.paving, 0)
      for (const x of [0, 8]) for (let y = 1; y < 3; y++) put(x, y, 4, B.post, 1)
      for (const x of [2, 6]) put(x, 1, 1, B.plank, 1)
      put(4, 2, 1, B.lantern, 1)
      break
    case 'care':
      house(0, 6, 0, 3, { wall: B.plaster, floor: B.paving })
      for (const x of [0, 1, 5, 6]) put(x, 1, 4, B.flower, 2)
      break
    case 'watch':
      for (let y = 0; y < 4; y++) box(0, 2, y, 0, 2, B.cobble, y ? 1 : 0)
      box(-1, 3, 4, -1, 3, B.plank, 1)
      for (const [x, z] of [
        [-1, -1],
        [3, -1],
        [-1, 3],
        [3, 3],
      ])
        for (let y = 5; y < 7; y++) put(x, y, z, B.post, 1)
      box(-1, 3, 7, -1, 3, B.thatch, 2)
      box(0, 2, 8, 0, 2, B.thatch, 2)
      put(1, 5, 1, B.lantern, 2)
      break
    case 'gate':
      for (const x of [0, 1, 2, 8, 9, 10]) {
        put(x, 0, 1, B.cobble, 0)
        for (let y = 1; y < (x % 2 ? 4 : 5); y++) put(x, y, 1, B.log, 1)
      }
      for (const x of [3, 7]) for (const z of [0, 2]) for (let y = 1; y < 6; y++) put(x, y, z, B.post, 1)
      for (const x of [3, 7]) for (let y = 1; y < 6; y++) put(x, y, 1, B.log, 1)
      box(3, 7, 5, 0, 2, B.plank, 1)
      box(2, 8, 6, -1, 3, B.thatch, 2)
      box(3, 7, 7, 0, 2, B.thatch, 2)
      for (const x of [3, 7]) put(x, 4, 3, B.lantern, 2)
      break
    case 'study':
      house(0, 6, 0, 6, { wall: B.brick, low: B.cobble, floor: B.paving, tall: 4, roof: B.plank })
      put(2, 2, 6, B.air, 1)
      put(4, 2, 6, B.air, 1)
      put(3, 3, 3, B.lantern, 1)
      break
    case 'hall':
      house(0, 8, 0, 6, { wall: B.plank, low: B.cobble, floor: B.plank, tall: 4, horns })
      for (const x of [2, 6]) put(x, 3, 1, B.lantern, 1)
      break
    case 'halt':
      box(0, 10, 0, 0, 2, B.cobble, 0)
      box(0, 10, 1, 0, 2, B.paving, 0)
      box(0, 10, 0, 4, 4, B.rail, 0)
      for (const x of [2, 8]) for (let y = 2; y < 5; y++) put(x, y, 0, B.post, 1)
      box(1, 9, 5, -1, 2, B.thatch, 2)
      put(5, 2, 0, B.plank, 1)
      break
    case 'solar':
      box(0, 6, 0, 0, 4, B.paving, 0)
      for (const z of [0, 2, 4])
        for (let x = 0; x < 7; x++) {
          if (x % 3 === 0) put(x, 1, z, B.post, 1)
          put(x, 2, z, B.panel, 2)
        }
      break
    case 'road':
      box(0, w - 1, 0, 0, d - 1, B.paving, 0)
      break
    case 'bridge':
      box(0, w - 1, 0, 0, d - 1, B.plank, 0)
      for (let z = 0; z < d; z += 4) for (const x of [0, w - 1]) put(x, 1, z, B.post, 1)
      break
  }
  const pieces = [...cells.values()].sort((a, b) => a.stage - b.stage || a.y - b.y || a.z - b.z || a.x - b.x)
  return { pieces, w, d, door: kind === 'store' || kind === 'well' ? { x: mid, z: d + 1 } : { x: mid, z: d } }
}
export function rotated(x: number, z: number, w: number, d: number, r: number): [number, number] {
  return r === 1 ? [d - 1 - z, x] : r === 2 ? [w - 1 - x, d - 1 - z] : r === 3 ? [z, w - 1 - x] : [x, z]
}
