import { bagSize, durability, stackLimit, type Bill, type Item } from './rules'
export type Stack = { item: Item; n: number; wear?: number }
export type Slots = (Stack | null)[]
export const emptyBag = (): Slots => Array(bagSize).fill(null)
export const count = (s: Slots, item: Item) => s.reduce((n, a) => n + (a?.item === item ? a.n : 0), 0)
/** Adds items to a copy. Returns undefined, changing nothing, when they do not all fit. */
export function add(s: Slots, item: Item, n = 1): Slots | undefined {
  const out = s.map((a) => a && { ...a }),
    limit = stackLimit(item)
  for (const a of out)
    if (a?.item === item && a.n < limit && n > 0) {
      const k = Math.min(limit - a.n, n)
      a.n += k
      n -= k
    }
  for (let i = 0; i < out.length && n > 0; i++)
    if (!out[i]) {
      const k = Math.min(limit, n)
      out[i] = durability[item] ? { item, n: k, wear: 0 } : { item, n: k }
      n -= k
    }
  return n > 0 ? undefined : out
}
/** Removes items from a copy. Returns undefined, changing nothing, when any are missing. */
export function take(s: Slots, bill: Bill): Slots | undefined {
  const out = s.map((a) => a && { ...a })
  for (const [item, need] of Object.entries(bill) as [Item, number][]) {
    let n = need
    for (let i = out.length - 1; i >= 0 && n > 0; i--) {
      const a = out[i]
      if (a?.item !== item) continue
      const k = Math.min(a.n, n)
      a.n -= k
      n -= k
      if (!a.n) out[i] = null
    }
    if (n > 0) return
  }
  return out
}
export function addAll(s: Slots, bill: Bill) {
  let out: Slots | undefined = s
  for (const [k, n] of Object.entries(bill) as [Item, number][]) if (out && n > 0) out = add(out, k, n)
  return out
}
/** Wears the first matching tool. A worn-out tool leaves its slot. */
export function wear(s: Slots, item: Item, amount: number): Slots {
  const i = s.findIndex((a) => a?.item === item)
  if (i < 0) return s
  const out = [...s],
    a = { ...out[i]!, wear: (out[i]!.wear || 0) + amount }
  out[i] = a.wear >= durability[item]! ? null : a
  return out
}
export const usable = (s: Slots, item: Item, need: number) =>
  s.some((a) => a?.item === item && durability[item]! - (a.wear || 0) >= need)
