import { B, blocks } from './blocks'
import { height, margin, span, type XYZ } from './generate'
import type { Voxels } from './voxels'
export const step = 1 / 60
const half = 0.3,
  tall = 1.8
export const eye = 1.62
export type Body = XYZ & {
  vx: number
  vy: number
  vz: number
  grounded: boolean
  wet: 0 | 1 | 2
  fall: number
}
export type Wish = { x: number; z: number; jump: boolean; speed: number; autostep: boolean }
export const body = (p: XYZ): Body => ({
  x: p.x,
  y: p.y,
  z: p.z,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: false,
  wet: 0,
  fall: 0,
})
export function obstructed(w: Voxels, x: number, y: number, z: number) {
  for (let i = Math.floor(x - half); i <= Math.floor(x + half); i++)
    for (let k = Math.floor(z - half); k <= Math.floor(z + half); k++)
      for (let j = Math.floor(y + 1e-4); j <= Math.floor(y + tall - 1e-4); j++)
        if (w.solid(i, j, k)) return true
  return false
}
/** Does a unit block at x, y, z overlap a standing person? */
export const overlaps = (p: XYZ, x: number, y: number, z: number, h = tall) =>
  p.x + half > x &&
  p.x - half < x + 1 &&
  p.z + half > z &&
  p.z - half < z + 1 &&
  p.y + h > y + 1e-3 &&
  p.y < y + 1 - 1e-3
/** One fixed step. Returns the fall distance when landing on dry ground. */
export function move(w: Voxels, b: Body, wish: Wish): number {
  const at = (dy: number) => w.get(Math.floor(b.x), Math.floor(b.y + dy), Math.floor(b.z))
  b.wet = at(0.9) === B.water ? 2 : at(0.2) === B.water ? 1 : 0
  const wading = blocks[at(0.2)].kind === 'sheet' || at(0.2) === B.rice
  const speed = wish.speed * (b.wet === 2 ? 0.55 : b.wet ? 0.7 : wading ? 0.82 : 1)
  const grip = b.grounded ? 0.28 : b.wet ? 0.12 : 0.09
  b.vx += (wish.x * speed - b.vx) * grip
  b.vz += (wish.z * speed - b.vz) * grip
  // Come to a true stop, so a resting position is exact and repeatable.
  if (!wish.x && Math.abs(b.vx) < 0.02) b.vx = 0
  if (!wish.z && Math.abs(b.vz) < 0.02) b.vz = 0
  if (b.wet === 2) {
    b.vy += (wish.jump ? 22 : -5) * step
    b.vy = Math.max(-2.4, Math.min(4.2, b.vy * 0.96))
    // A last push helps swimmers over a bank.
    if (wish.jump && at(1.5) !== B.water) b.vy = Math.max(b.vy, 4.6)
  } else {
    b.vy = Math.max(-38, b.vy - 25 * step)
    if (wish.jump && (b.grounded || b.wet === 1)) {
      b.vy = b.wet ? 6.6 : 8.3
      b.grounded = false
    }
  }
  const wasGrounded = b.grounded
  for (const axis of ['x', 'z'] as const) {
    const delta = (axis === 'x' ? b.vx : b.vz) * step
    if (!delta) continue
    const to = Math.max(margin, Math.min(span - margin, b[axis] + delta))
    const nx = axis === 'x' ? to : b.x,
      nz = axis === 'z' ? to : b.z
    if (!obstructed(w, nx, b.y, nz)) b[axis] = to
    else if (
      wish.autostep &&
      (wasGrounded || b.wet) &&
      !obstructed(w, nx, b.y + 1.02, nz) &&
      !obstructed(w, b.x, b.y + 1.02, b.z)
    ) {
      b[axis] = to
      b.y = Math.floor(b.y + 1.02)
      if (b.vy < 0) b.vy = 0
    } else if (axis === 'x') b.vx = 0
    else b.vz = 0
  }
  const dy = b.vy * step
  let landed = 0
  b.grounded = false
  if (!obstructed(w, b.x, b.y + dy, b.z)) {
    b.y += dy
    if (dy < 0 && !b.wet) b.fall -= dy
    else if (b.wet) b.fall = 0
  } else {
    if (dy < 0) {
      b.y = Math.floor(b.y + dy) + 1
      // Snapping can leave the feet inside a block when stacked blocks change under the player.
      if (obstructed(w, b.x, b.y, b.z)) b.y = Math.ceil(b.y - dy)
      b.grounded = true
      landed = b.fall
      b.fall = 0
    }
    b.vy = 0
  }
  if (b.y > height + 6) b.y = height + 6
  return landed
}
/** Nearest free standing position, searched outward. Used for spawning and for obstructed saves. */
export function safe(w: Voxels, p: XYZ): XYZ {
  if (p.y > 1 && !obstructed(w, p.x, p.y, p.z)) return p
  const x0 = Math.floor(p.x),
    z0 = Math.floor(p.z)
  for (let r = 0; r < 24; r++)
    for (let i = -r; i <= r; i++)
      for (let k = -r; k <= r; k++) {
        if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue
        const x = x0 + i + 0.5,
          z = z0 + k + 0.5
        if (x < margin || z < margin || x > span - margin || z > span - margin) continue
        for (let y = Math.max(2, Math.floor(p.y) - 4); y < height; y++)
          if (
            w.solid(x0 + i, y - 1, z0 + k) &&
            !obstructed(w, x, y, z) &&
            w.get(x0 + i, y, z0 + k) !== B.water
          )
            return { x, y, z }
      }
  return { x: x0 + 0.5, y: height, z: z0 + 0.5 }
}
export type Hit = XYZ & { nx: number; ny: number; nz: number; block: number; dist: number }
/** Grid traversal to the first targetable block. Water is passed through. */
export function raycast(w: Voxels, o: XYZ, d: XYZ, far: number, solidOnly = false): Hit | undefined {
  let x = Math.floor(o.x),
    y = Math.floor(o.y),
    z = Math.floor(o.z),
    nx = 0,
    ny = 0,
    nz = 0,
    t = 0
  const sx = Math.sign(d.x),
    sy = Math.sign(d.y),
    sz = Math.sign(d.z)
  const dx = sx ? 1 / Math.abs(d.x) : Infinity,
    dy = sy ? 1 / Math.abs(d.y) : Infinity,
    dz = sz ? 1 / Math.abs(d.z) : Infinity
  let tx = sx ? (sx > 0 ? x + 1 - o.x : o.x - x) * dx : Infinity,
    ty = sy ? (sy > 0 ? y + 1 - o.y : o.y - y) * dy : Infinity,
    tz = sz ? (sz > 0 ? z + 1 - o.z : o.z - z) * dz : Infinity
  while (t <= far) {
    const block = w.get(x, y, z)
    if (block && (solidOnly ? blocks[block].solid : blocks[block].hard !== Infinity))
      return { x, y, z, nx, ny, nz, block, dist: t }
    if (tx < ty && tx < tz) {
      x += sx
      t = tx
      tx += dx
      nx = -sx
      ny = nz = 0
    } else if (ty < tz) {
      y += sy
      t = ty
      ty += dy
      ny = -sy
      nx = nz = 0
    } else {
      z += sz
      t = tz
      tz += dz
      nz = -sz
      nx = ny = 0
    }
  }
}
