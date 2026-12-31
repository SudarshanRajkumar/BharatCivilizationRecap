// Deterministic hashing and value noise. World generation never touches Game.rng.
export function hash(seed: number, x: number, z = 0, salt = 0) {
  let h =
    (seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(salt | 0, 2246822519)) | 0
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  return (h ^ (h >>> 16)) >>> 0
}
export const rand = (seed: number, x: number, z = 0, salt = 0) => hash(seed, x, z, salt) / 4294967296
const fade = (t: number) => t * t * (3 - 2 * t)
export function noise(seed: number, x: number, z: number, salt = 0) {
  const x0 = Math.floor(x),
    z0 = Math.floor(z),
    u = fade(x - x0),
    v = fade(z - z0)
  const a = rand(seed, x0, z0, salt),
    b = rand(seed, x0 + 1, z0, salt),
    c = rand(seed, x0, z0 + 1, salt),
    d = rand(seed, x0 + 1, z0 + 1, salt)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export const fbm = (seed: number, x: number, z: number, salt = 0) =>
  noise(seed, x, z, salt) * 0.57 +
  noise(seed, x * 2.03, z * 2.03, salt + 1) * 0.28 +
  noise(seed, x * 4.1, z * 4.1, salt + 2) * 0.15
export const smooth = (a: number, b: number, v: number) => fade(Math.max(0, Math.min(1, (v - a) / (b - a))))
export function textHash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
