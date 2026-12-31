import { create } from 'zustand'
import type { Plan, PlanKind, Target, Tone } from '../../lib/world/session'
export type Panel = 'bag' | 'plans' | 'talk' | 'store' | 'farm' | 'market' | 'pause'
export type Quality = 'light' | 'balanced' | 'high'
export type Toast = { id: number; text: string; tone: Tone }
export type Stats = {
  fps: number
  ms: number
  worst: number
  calls: number
  triangles: number
  chunks: number
  memory?: number
  ratio: number
  cpu: number
}
/** What the interface shows. The renderer pushes small snapshots here, never per-frame positions. */
export type Hud = {
  ready: boolean
  loading: number
  panel?: Panel
  /** Person, farm or building the open panel is about. */
  about?: number
  strategy: boolean
  /** Overhead tab, remembered while blueprints and panels open and close. */
  tab: 'year' | 'people' | 'policy'
  /** Pointer is captured for mouse look. */
  locked: boolean
  /** Look by dragging, used on touch and when capture is refused. */
  drag: boolean
  touch: boolean
  /** Bumped whenever the settlement changes, so panels re-read it. */
  rev: number
  hour: number
  day: number
  prompt?: Target
  aim?: { name: string; note?: string }
  progress: number
  plan?: { kind: PlanKind; rot: number }
  site?: Plan
  toasts: Toast[]
  quality: Quality
  edge: boolean
  stats?: Stats
}
export const blank: Hud = {
  ready: false,
  loading: 0,
  panel: undefined,
  about: undefined,
  strategy: false,
  tab: 'year',
  locked: false,
  drag: false,
  touch: false,
  rev: 0,
  hour: 7.5,
  day: 1,
  prompt: undefined,
  aim: undefined,
  progress: 0,
  plan: undefined,
  site: undefined,
  toasts: [],
  quality: 'balanced',
  edge: false,
  stats: undefined,
}
export const useHud = create<Hud>(() => blank)
