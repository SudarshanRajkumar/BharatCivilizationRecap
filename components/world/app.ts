import { useAtlas } from '../../lib/store'
import { build, exitWorld, load, save } from '../../lib/controller'
import { blocks } from '../../lib/world/blocks'
import { margin, span } from '../../lib/world/generate'
import { raycast, type Hit } from '../../lib/world/physics'
import { buildings, hotbarSize, itemBlock, itemName, reach } from '../../lib/world/rules'
import { Session, still, type Input, type PlanKind, type Result, type Tone } from '../../lib/world/session'
import type { Kit, WorldState } from '../../lib/world/state'
import { blank, useHud, type Hud, type Panel, type Quality } from './hud'
import { View } from './view'
const hud = useHud.getState
const set = (p: Partial<Hud>) => useHud.setState(p)
const qualityKey = 'bharatciv:quality'
const stored = (): Quality | undefined => {
  try {
    const q = localStorage.getItem(qualityKey)
    return q === 'light' || q === 'balanced' || q === 'high' ? q : undefined
  } catch {}
}
type Finger = {
  x: number
  y: number
  x0: number
  y0: number
  at: number
  moved: boolean
  button: number
  touch: boolean
}
/** One visit to a settlement: input, frame loop, commands and cleanup. */
export class App {
  readonly session: Session
  readonly view: View
  private raf = 0
  private then = 0
  private keys = new Set<string>()
  private mouse = false
  private fingers = new Map<number, Finger>()
  private pointer = { x: 0, y: 0 }
  private stick = { x: 0, y: 0 }
  private held = { gather: false, jump: false }
  private hit?: Hit
  private seen = 0
  private changed = false
  private lastToast = { text: '', at: 0 }
  private toastId = 0
  private lockLeft = -9999
  private quietUnlock = false
  private repeat = 0
  private chosen = !!stored()
  private settledFrames = 0
  private off: (() => void)[] = []
  private dead = false
  private slow = 0
  constructor(
    readonly host: HTMLElement,
    readonly canvas: HTMLCanvasElement,
    state: WorldState,
    kit: Kit
  ) {
    this.session = new Session(state, kit, {
      game: () => useAtlas.getState().game,
      build: (key) => build(key),
    })
    this.session.onSay = (t, tone) => this.toast(t, tone)
    this.session.onDirty = () => {
      this.changed = true
      if (!useAtlas.getState().dirty) useAtlas.setState({ dirty: true })
    }
    const touch = matchMedia('(pointer: coarse)').matches,
      quality = stored() || (touch ? 'light' : 'balanced')
    useHud.setState({ ...blank, quality, touch, drag: touch, strategy: state.camera.strategy })
    this.view = new View(host, canvas, this.session, quality)
    this.view.onLost = () =>
      this.toast('The graphics device was reset. Save, then reopen the world from the map.', 'bad')
    const t = state.camera.target || this.session.body
    this.view.lookFrom(t)
    this.view.skipTransition(state.camera.strategy)
    this.listen()
    if (this.session.recovered)
      this.toast('Your saved position was blocked, so you were moved to open ground.', 'info')
    this.then = performance.now()
    this.raf = requestAnimationFrame(this.loop)
    if (/[?&]inspect\b/.test(location.search)) (window as { bharat?: App }).bharat = this
  }
  // ---------------------------------------------------------------- input
  private on<K extends keyof WindowEventMap>(
    target: EventTarget,
    type: K,
    fn: (e: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions
  ) {
    target.addEventListener(type, fn as EventListener, options)
    this.off.push(() => target.removeEventListener(type, fn as EventListener, options))
  }
  private listen() {
    const c = this.canvas
    this.on(window, 'keydown', this.keydown)
    this.on(window, 'keyup', (e) => this.keys.delete(e.code))
    this.on(window, 'blur', () => this.release())
    this.on(document, 'visibilitychange' as 'blur', () => this.release())
    this.on(c, 'pointerdown', this.down)
    this.on(c, 'pointermove', this.moved)
    this.on(c, 'pointerup', this.up)
    this.on(c, 'pointercancel', this.up)
    this.on(c, 'contextmenu', (e) => e.preventDefault())
    this.on(c, 'wheel', this.wheel, { passive: false })
    this.on(document, 'pointerlockchange' as 'blur', () => {
      const locked = document.pointerLockElement === c
      // Capture is granted a moment after it is requested. If a menu, dialog or the overhead view opened in
      // between, hand the pointer straight back so nothing on screen becomes unreachable.
      if (locked && (hud().panel || hud().strategy || useAtlas.getState().ask)) {
        this.quietUnlock = true
        document.exitPointerLock()
        return
      }
      if (!locked) {
        this.lockLeft = performance.now()
        this.release()
        // Leaving capture with Escape pauses. Opening a panel or the overhead view does not.
        if (hud().locked && !this.quietUnlock && !hud().panel && !hud().strategy && !useAtlas.getState().ask)
          this.open('pause')
      }
      this.quietUnlock = false
      set({ locked })
    })
    this.on(document, 'pointerlockerror' as 'blur', () => this.refused())
  }
  private refused() {
    // Browsers refuse for about a second after Escape. That is not a missing feature.
    if (performance.now() - this.lockLeft < 2200 || hud().drag) return
    set({ drag: true })
    this.toast(
      'Mouse capture is unavailable, so drag to look. Hold still to gather, right click to place.',
      'info'
    )
  }
  private capture() {
    if (hud().drag || hud().strategy || document.pointerLockElement === this.canvas) return
    try {
      const p = this.canvas.requestPointerLock() as Promise<void> | undefined
      p?.catch?.(() => this.refused())
    } catch {
      this.refused()
    }
  }
  private uncapture() {
    if (document.pointerLockElement !== this.canvas) return
    this.quietUnlock = true
    document.exitPointerLock()
  }
  /** Drops every held input, so nothing keeps moving behind a menu or another window. */
  private release() {
    this.keys.clear()
    this.mouse = false
    this.fingers.clear()
    this.stick = { x: 0, y: 0 }
    this.held = { gather: false, jump: false }
    this.session?.release()
  }
  private get free() {
    const h = hud()
    return h.ready && !h.panel && !useAtlas.getState().ask
  }
  private keydown = (e: KeyboardEvent) => {
    if (useAtlas.getState().ask || e.ctrlKey || e.metaKey || e.altKey) return
    const h = hud(),
      typing = e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)
    if (e.code === 'Escape') {
      e.preventDefault()
      if (h.panel) this.close()
      else if (h.plan) this.cancelPlan()
      else if (h.strategy) this.toggleStrategy()
      else this.open('pause')
      return
    }
    if (typing || !h.ready) return
    const press: Record<string, () => void> = {
      KeyI: () => this.toggle('bag'),
      KeyB: () => (h.plan ? this.cancelPlan() : this.toggle('plans')),
      KeyC: () => this.toggleStrategy(),
      KeyM: () => this.askLeave(),
      KeyV: () => this.toggleCamera(),
      KeyE: () => (h.panel ? this.close() : this.interact()),
      KeyR: () => this.rotate(),
      KeyG: () => this.place(),
      Enter: () => this.confirmPlan(),
      NumpadEnter: () => this.confirmPlan(),
    }
    const digit = /^Digit([1-9])$/.exec(e.code)
    if (press[e.code] && !(e.code.endsWith('Enter') && (!h.plan || h.panel))) {
      e.preventDefault()
      if (!e.repeat) press[e.code]()
      return
    }
    if (h.panel) return
    if (digit) {
      e.preventDefault()
      return this.select(+digit[1] - 1)
    }
    if (/^(Key[WASDF]|Arrow|Space|Shift)/.test(e.code)) {
      e.preventDefault()
      this.keys.add(e.code)
    }
  }
  private down = (e: PointerEvent) => {
    if (!this.free) return
    const h = hud(),
      touch = e.pointerType !== 'mouse'
    if (touch && !h.touch) set({ touch: true, drag: true })
    this.aimAt(e)
    if (h.locked) {
      if (e.button === 0) {
        if (h.plan) this.confirmPlan()
        else this.mouse = true
      } else if (e.button === 2) {
        if (h.plan) this.rotate()
        else {
          this.place()
          this.repeat = 0.3
          this.keys.add('Placing')
        }
      }
      return
    }
    e.preventDefault()
    this.canvas.setPointerCapture(e.pointerId)
    this.fingers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      x0: e.clientX,
      y0: e.clientY,
      at: performance.now(),
      moved: false,
      button: e.button,
      touch,
    })
    if (h.strategy) return
    if (!h.drag && !touch) {
      if (e.button === 0) this.capture()
      return
    }
    if (e.button === 2 && !h.plan) this.place()
  }
  private aimAt(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect()
    this.pointer = {
      x: ((e.clientX - r.left) / r.width) * 2 - 1,
      y: -((e.clientY - r.top) / r.height) * 2 + 1,
    }
  }
  private turn(dx: number, dy: number) {
    const p = this.session.state.player
    p.yaw = (p.yaw - dx) % (Math.PI * 2)
    p.pitch = Math.max(-1.53, Math.min(1.53, p.pitch - dy))
  }
  private moved = (e: PointerEvent) => {
    const h = hud()
    if (h.locked) {
      if (this.free && !h.strategy) this.turn(e.movementX * 0.0023, e.movementY * 0.0023)
      return
    }
    this.aimAt(e)
    const f = this.fingers.get(e.pointerId)
    if (!f || !this.free) return
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > (f.touch ? 9 : 5)) f.moved = true
    if (h.strategy) {
      const other = [...this.fingers.values()].find((o) => o !== f),
        c = this.session.state.camera
      if (other) {
        const was = Math.hypot(other.x - f.x, other.y - f.y),
          now = Math.hypot(other.x - e.clientX, other.y - e.clientY)
        this.zoom(was / Math.max(1, now))
      } else if (f.moved) {
        if (f.button === 2 || e.shiftKey) this.pan(-dx * c.dist * 0.0018, dy * c.dist * 0.0018)
        else {
          c.yaw -= dx * 0.006
          c.pitch = Math.max(0.22, Math.min(1.45, c.pitch + dy * 0.005))
        }
      }
    } else if (h.drag && f.moved) this.turn(dx * 0.0052, dy * 0.0046)
    f.x = e.clientX
    f.y = e.clientY
  }
  private up = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId),
      h = hud()
    this.fingers.delete(e.pointerId)
    if (e.button === 0 || !f) this.mouse = false
    this.keys.delete('Placing')
    if (!f || f.moved || e.type === 'pointercancel' || !this.free || performance.now() - f.at > 450) return
    if (h.strategy) {
      if (f.button === 2) return
      if (h.plan && !f.touch) this.confirmPlan()
      else if (!h.plan) this.pick()
    } else if (h.drag && !f.touch && h.plan && f.button === 0) this.confirmPlan()
  }
  private wheel = (e: WheelEvent) => {
    e.preventDefault()
    if (!this.free) return
    if (hud().strategy) this.zoom(Math.exp(Math.max(-1, Math.min(1, e.deltaY / 400))))
    else if (Math.abs(e.deltaY) > 4) this.select(this.session.kit.selected + Math.sign(e.deltaY))
  }
  private zoom(k: number) {
    const c = this.session.state.camera
    c.dist = Math.max(14, Math.min(130, c.dist * k))
  }
  private pan(side: number, ahead: number) {
    const { yaw } = this.session.state.camera,
      t = this.view.target
    t.x = Math.max(margin, Math.min(span - margin, t.x + Math.cos(yaw) * side - Math.sin(yaw) * ahead))
    t.z = Math.max(margin, Math.min(span - margin, t.z - Math.sin(yaw) * side - Math.cos(yaw) * ahead))
  }
  /** Touch controls feed the same inputs as the keyboard. */
  setStick(x: number, y: number) {
    this.stick = { x, y }
  }
  hold(key: 'gather' | 'jump', on: boolean) {
    this.held[key] = on && this.free
    if (!on && key === 'gather') this.session.release()
  }
  private input(): Input {
    const k = this.keys,
      s = this.stick,
      n = (a: string) => (k.has(a) ? 1 : 0)
    return {
      ahead: n('KeyW') - n('KeyS') + s.y,
      side: n('KeyD') - n('KeyA') + s.x,
      jump: k.has('Space') || this.held.jump,
      sprint: k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(s.x, s.y) > 0.97,
    }
  }
  // ---------------------------------------------------------------- frame loop
  private loop = (now: number) => {
    if (this.dead) return
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(0.1, Math.max(0, (now - this.then) / 1000)),
      s = this.session,
      h = hud()
    this.then = now
    const focus = h.strategy ? { x: this.view.target.x, y: 0, z: this.view.target.z } : s.body
    const loaded = this.view.stream(focus, h.ready ? undefined : 30)
    if (!h.ready) {
      set(loaded >= 1 ? { ready: true, loading: 1 } : { loading: loaded })
      if (loaded >= 1) this.view.clearTimes()
    }
    const free = this.free,
      frozen = h.panel === 'pause' || !!useAtlas.getState().ask || !h.ready
    if (free && !h.strategy) {
      const k = this.keys,
        t = dt * 1.9,
        n = (a: string) => (k.has(a) ? 1 : 0)
      const yaw = n('ArrowRight') - n('ArrowLeft'),
        pitch = n('ArrowDown') - n('ArrowUp')
      if (yaw || pitch) this.turn(yaw * t, pitch * t * 0.7)
    }
    if (!frozen) s.update(dt, free && !h.strategy ? this.input() : still)
    if (free && h.strategy) {
      const { ahead, side } = this.input(),
        v = s.state.camera.dist * dt * 0.8
      if (ahead || side) this.pan(side * v, ahead * v)
      const t = this.view.target
      t.y += (s.world.ground(Math.floor(t.x), Math.floor(t.z), 58) + 1 - t.y) * Math.min(1, dt * 4)
    }
    this.act(dt, free, h)
    const { cell, reason } = h.strategy || h.plan ? { cell: undefined, reason: undefined } : s.aim(this.hit)
    this.view.render(dt, {
      strategy: h.strategy,
      hit: free ? this.hit : undefined,
      cell: free ? cell : undefined,
      cellOk: !reason,
      progress: h.progress,
      plan: free || h.panel === undefined ? h.site : undefined,
      held: s.held(),
      busyHands: h.progress > 0,
    })
    if (h.ready) this.watchSpeed()
    if (now - this.seen > 110) {
      this.seen = now
      this.report(reason)
    }
  }
  private act(dt: number, free: boolean, h: Hud) {
    const s = this.session,
      { o, d, far } = this.view.ray(h.strategy, this.pointer.x, this.pointer.y)
    if (h.plan && free) {
      const at =
        raycast(s.world, o, d, h.strategy ? far : 18, true) || (h.strategy ? undefined : this.ahead())
      const site = s.plan(h.plan.kind, at && { x: at.x, y: at.y, z: at.z }, h.plan.rot, h.strategy)
      if (site !== h.site) set({ site })
      this.hit = undefined
    } else {
      if (h.site) set({ site: undefined })
      this.hit = free && !h.strategy ? raycast(s.world, o, d, reach + 0.4) : undefined
    }
    const pressed = [...this.fingers.values()].some(
      (f) => h.drag && !f.moved && f.button === 0 && performance.now() - f.at > 210
    )
    const gather =
      free && !h.strategy && !h.plan && (this.mouse || pressed || this.held.gather || this.keys.has('KeyF'))
    const progress = gather ? s.gather(this.hit, dt) : 0
    if (!gather) s.release()
    if (Math.abs(progress - h.progress) > 0.015 || (!progress && h.progress)) set({ progress })
    if (this.keys.has('Placing') && free) {
      this.repeat -= dt
      if (this.repeat <= 0) {
        this.repeat = 0.22
        this.place(true)
      }
    }
  }
  /** With the view on the horizon, a blueprint rests on the ground a few steps in front. */
  private ahead() {
    const { body: b, look, world } = this.session,
      n = Math.hypot(look.x, look.z) || 1
    const x = Math.floor(b.x + (look.x / n) * 7),
      z = Math.floor(b.z + (look.z / n) * 7)
    return { x, y: world.ground(x, z, Math.min(62, Math.floor(b.y) + 5)), z }
  }
  /** Pushes a small snapshot to the interface about nine times a second. */
  private report(reason?: string) {
    const s = this.session,
      h = hud(),
      next: Partial<Hud> = {}
    const put = <K extends keyof Hud>(k: K, v: Hud[K]) => {
      if (h[k] !== v) next[k] = v
    }
    if (this.changed) {
      this.changed = false
      next.rev = h.rev + 1
    }
    put('hour', Math.floor(s.hour * 12) / 12)
    put('day', s.day)
    put('edge', s.atEdge)
    const t = this.free && !h.strategy && !h.plan ? s.target() : undefined
    if (t?.label !== h.prompt?.label || t?.id !== h.prompt?.id) next.prompt = t
    s.attention = t?.type === 'person' ? t.id : h.panel === 'talk' ? h.about : undefined
    const hit = this.hit,
      info = hit && blocks[hit.block]
    const tool = info?.tool,
      item = s.held()
    const note =
      item && itemBlock(item) && reason
        ? reason
        : tool && tool !== item && info.hard >= 1
          ? 'Faster with a ' + itemName(tool).toLowerCase()
          : undefined
    if (info?.name !== h.aim?.name || note !== h.aim?.note) next.aim = info && { name: info.name, note }
    if (s.kit.rules === 'survival' || h.panel === 'pause') next.rev = h.rev + 1
    if (h.panel === 'pause') next.stats = this.view.stats()
    if (Object.keys(next).length) set(next)
  }
  /** Drops to the light preset once if the first seconds run slowly and no preset was chosen. */
  private watchSpeed() {
    if (this.chosen || hud().quality === 'light' || ++this.settledFrames < 50 || this.settledFrames % 25)
      return
    this.slow = this.view.average > 40 ? this.slow + 1 : 0
    if (this.slow < 2) return
    this.setQuality('light', false)
    this.toast('Switched to light graphics for smoother movement. You can change this in Pause.', 'info')
  }
  // ---------------------------------------------------------------- commands
  toast(text: string, tone: Tone = 'info') {
    const now = performance.now()
    if (this.lastToast.text === text && now - this.lastToast.at < 1400) return
    this.lastToast = { text, at: now }
    const id = ++this.toastId
    set({ toasts: [...hud().toasts, { id, text, tone }].slice(-4) })
    window.setTimeout(
      () => !this.dead && set({ toasts: hud().toasts.filter((t) => t.id !== id) }),
      4200 + text.length * 35
    )
  }
  tell(r: Result, quiet = false) {
    if (!r.ok) this.toast(r.reason, 'bad')
    else if (!quiet) this.toast(r.note, 'good')
    this.changed = true
    return r.ok
  }
  open(panel: Panel, about?: number) {
    this.release()
    set({ panel, about, prompt: undefined })
    this.uncapture()
  }
  /** Closing from a click or key press counts as a gesture, so mouse look can resume at once. */
  close(resume = true) {
    set({ panel: undefined, about: undefined })
    this.canvas.focus({ preventScroll: true })
    if (resume) this.capture()
  }
  toggle(panel: Panel) {
    if (hud().panel === panel) this.close()
    else this.open(panel)
  }
  select(i: number) {
    this.session.select(((i % hotbarSize) + hotbarSize) % hotbarSize)
    set({ rev: hud().rev + 1 })
  }
  toggleCamera() {
    if (hud().strategy) return
    const c = this.session.state.camera
    c.mode = c.mode === 'first' ? 'third' : 'first'
    this.session.onDirty?.()
  }
  toggleStrategy() {
    if (hud().panel) set({ panel: undefined, about: undefined })
    const strategy = !hud().strategy,
      c = this.session.state.camera
    this.release()
    if (strategy) {
      this.view.lookFrom(this.session.body)
      this.uncapture()
    }
    c.strategy = strategy
    set({ strategy, prompt: undefined, plan: undefined, site: undefined })
    if (!strategy) this.capture()
  }
  interact() {
    if (!this.free || hud().strategy || hud().plan) return
    const t = this.session.target()
    if (!t) return
    if (t.type === 'person') return this.meet(t.id)
    if (t.type === 'site') this.tell(this.session.help(t.id), true)
    else this.open(t.type, t.id)
  }
  meet(id: number) {
    if (id === 1) this.session.state.met = true
    this.open('talk', id)
  }
  private place(again = false) {
    if (!this.free || hud().strategy || hud().plan) return
    const item = this.session.held(),
      r = this.session.place(this.hit)
    if (!r.ok) {
      if (!again) this.toast(r.reason, 'bad')
    } else if (item && !itemBlock(item)) this.toast(r.note, 'good')
    this.changed = true
  }
  placeNow = () => this.place()
  startPlan(kind: PlanKind) {
    set({
      panel: undefined,
      about: undefined,
      plan: { kind, rot: this.facing() },
      site: undefined,
      prompt: undefined,
    })
    this.canvas.focus({ preventScroll: true })
    this.capture()
  }
  /** Buildings start with the door facing the player. */
  private facing() {
    const yaw = hud().strategy ? this.session.state.camera.yaw : this.session.state.player.yaw
    return (((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4) as number
  }
  rotate() {
    const { plan } = hud()
    if (plan) set({ plan: { ...plan, rot: (plan.rot + 1) % 4 } })
  }
  cancelPlan() {
    set({ plan: undefined, site: undefined })
  }
  confirmPlan() {
    const { plan, site, strategy } = hud()
    if (!plan || !this.free) return
    if (!site) return this.toast('Aim at the ground first', 'bad')
    // The plan closes on success, so a second click cannot confirm it again.
    if (this.tell(this.session.confirm(site, strategy))) this.cancelPlan()
  }
  private pick() {
    const s = this.session,
      { o, d } = this.view.ray(true, this.pointer.x, this.pointer.y)
    let best = 1.4,
      person: number | undefined
    for (const p of s.state.people) {
      const v = { x: p.x - o.x, y: p.y + 1 - o.y, z: p.z - o.z },
        t = v.x * d.x + v.y * d.y + v.z * d.z
      const far = Math.hypot(v.x - d.x * t, v.y - d.y * t, v.z - d.z * t)
      if (far < best) {
        best = far
        person = p.id
      }
    }
    if (person) return this.meet(person)
    const at = raycast(s.world, o, d, 260, true)
    if (!at) return
    const f = s.farmAt(at.x, at.z)
    if (f) return this.open('farm', f.id)
    const b = s.state.buildings.find((a) => {
      const [w, l] = a.rot % 2 ? [...buildings[a.kind].size].reverse() : buildings[a.kind].size
      return at.x >= a.x - 1 && at.x <= a.x + w && at.z >= a.z - 1 && at.z <= a.z + l
    })
    if (!b) return
    if (!s.done(b))
      return this.toast(
        buildings[b.kind].name +
          (b.placed < b.total ? ' · ' + Math.floor((b.placed / b.total) * 100) + '% built' : ' · damaged'),
        'info'
      )
    if (b.kind === 'market') this.open('market', b.id)
    else if (b.kind === 'store' || buildings[b.kind].housing) this.open('store', b.id)
    else this.toast(buildings[b.kind].name + '. ' + buildings[b.kind].summary, 'info')
  }
  /** Centres the overhead camera on something in the settlement. */
  find(x: number, z: number) {
    this.view.target.set(x, this.view.target.y, z)
  }
  setQuality(q: Quality, remember = true) {
    this.view.setQuality(q)
    this.view.clearTimes()
    set({ quality: q })
    if (!remember) return
    this.chosen = true
    try {
      localStorage.setItem(qualityKey, q)
    } catch {}
  }
  async save() {
    this.keepCamera()
    const ok = await save()
    if (!this.dead) this.toast(useAtlas.getState().notice, ok ? 'good' : 'bad')
    return ok
  }
  private keepCamera() {
    const { x, y, z } = this.view.target
    this.session.state.camera.target = { x, y, z }
  }
  askLeave() {
    const { dirty, campaign } = useAtlas.getState(),
      name = this.session.state.meta.name
    this.release()
    this.uncapture()
    set({ panel: undefined, about: undefined })
    const failed = () =>
      useAtlas.setState({
        ask: {
          title: 'The save did not complete',
          body: 'Nothing was lost. ' + name + ' is still running here, and any earlier save is intact.',
          options: [{ label: 'Try again', run: attempt }, { label: 'Keep playing' }],
        },
      })
    const attempt = async () => ((await this.save()) ? this.leave() : failed())
    const discard = () =>
      useAtlas.setState({
        ask: {
          title: 'Discard everything since the last save?',
          body: 'The settlement, your belongings and the annual game all return to the last save.',
          options: [
            { label: 'Cancel' },
            {
              label: 'Discard changes',
              danger: true,
              run: async () => {
                if (campaign) await load(campaign.id)
              },
            },
          ],
        },
      })
    const saved = !!campaign?.savedAt
    useAtlas.setState({
      ask: {
        title: 'Return to the map of India?',
        body: dirty
          ? name +
            ' has changes that are not saved. Returning without saving keeps them only while this tab is open.'
          : saved
            ? 'Your buildings, belongings and annual game are saved. Saving again also records where you are standing.'
            : 'Nothing has been built or gathered in ' + name + ' yet.',
        options: [
          { label: 'Save and return', run: attempt },
          { label: 'Resume' },
          { label: 'Return without saving', run: () => this.leave() },
          ...(dirty && saved ? [{ label: 'Discard changes', danger: true, run: discard }] : []),
        ],
      },
    })
  }
  private leave() {
    this.keepCamera()
    exitWorld()
  }
  dispose() {
    if (this.dead) return
    this.dead = true
    cancelAnimationFrame(this.raf)
    this.release()
    for (const f of this.off) f()
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
    this.session.onSay = this.session.onDirty = undefined
    this.view.dispose()
    useHud.setState(blank)
    if ((window as { bharat?: App }).bharat === this) delete (window as { bharat?: App }).bharat
  }
}
