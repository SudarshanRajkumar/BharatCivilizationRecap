import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Backpack,
  Box,
  Droplets,
  Footprints,
  Hammer,
  Hand,
  Heart,
  Map as MapIcon,
  Menu,
  Orbit,
  RotateCw,
  Utensils,
  Wheat,
  X,
  Zap,
} from 'lucide-react'
import { useAtlas } from '../../lib/store'
import { fmt } from '../../lib/atlas'
import { projects, type Project } from '../../lib/simulation'
import { buildings, durability, hotbarSize, itemName, type Bill, type Item } from '../../lib/world/rules'
import { count } from '../../lib/world/bag'
import { featured, regionName } from '../../lib/world/places'
import { nextGoal } from '../../lib/world/guide'
import type { App } from './app'
import { icon } from './icons'
import { useHud, type Panel } from './hud'
import { Bag, Farm, Market, Pause, Plans, Store, Talk } from './Panels'
import { Strategy } from './Strategy'
export function Icon({ item, app }: { item: Item; app: App }) {
  return (
    <img src={icon(item, app.session.state.meta.profile)} alt="" width={36} height={36} draggable={false} />
  )
}
export const clock = (h: number) =>
  String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0')
/** A list of materials that shows what is already in the bag. */
export function Needs({ needs, app }: { needs: Bill; app: App }) {
  return (
    <span className="needs">
      {(Object.entries(needs) as [Item, number][]).map(([k, n]) => {
        const have = count(app.session.kit.slots, k)
        return (
          <span key={k} className={have >= n ? 'ok' : 'short'}>
            <Icon item={k} app={app} />
            {itemName(k)} {Math.min(have, n)}/{n}
          </span>
        )
      })}
    </span>
  )
}
const titles: Record<Panel, string> = {
  bag: 'Bag and crafting',
  plans: 'Blueprints',
  talk: 'Conversation',
  store: 'Village store',
  farm: 'Farm plot',
  market: 'Market stall',
  pause: 'Paused',
}
export function Overlay({ app }: { app: App }) {
  const h = useHud(),
    { game, dirty, campaign, ask } = useAtlas()
  if (!h.ready || !game) return null
  const s = app.session,
    { meta } = s.state,
    f = featured[meta.place]
  const goal = nextGoal(s, game, !!campaign?.savedAt, h.touch)
  const locked = h.locked || h.drag || h.strategy
  return (
    <>
      <div className="worldTop">
        <div className="glass place">
          <h1>{f ? f.title : meta.name}</h1>
          <p>{f ? 'Fictional reconstruction' : 'Generated landscape · ' + regionName(meta.code)}</p>
          <p className="when">
            <b>{fmt(game.year)}</b> · local day {h.day}, {clock(h.hour)}
          </p>
        </div>
        {!h.strategy && !h.panel && !h.plan && (
          <div className="glass goal" aria-label="Next goal">
            <small>{goal.index ? 'First steps · ' + goal.index + ' of ' + goal.total : 'Next'}</small>
            <b>{goal.text}</b>
            {goal.detail && <span>{goal.detail}</span>}
          </div>
        )}
      </div>
      <div className="worldTools">
        <div className="glass chips3" aria-label="Annual game">
          <span title="Treasury">
            <b>{game.treasury}</b> treasury
          </span>
          <span title="Residents represented here">
            <b>
              {s.citizens.length}/{s.housing}
            </b>{' '}
            residents
          </span>
        </div>
        <Tool label="Bag" k="I" on={() => app.toggle('bag')} active={h.panel === 'bag'} icon={<Backpack />} />
        <Tool
          label="Blueprints"
          k="B"
          on={() => app.toggle('plans')}
          active={h.panel === 'plans' || !!h.plan}
          icon={<Hammer />}
        />
        <Tool
          label={h.strategy ? 'Ground view' : 'Overhead view'}
          k="C"
          on={() => app.toggleStrategy()}
          active={h.strategy}
          icon={h.strategy ? <Footprints /> : <Orbit />}
        />
        <Tool label="Map of India" k="M" on={() => app.askLeave()} icon={<MapIcon />} />
        <Tool label="Menu" k="Esc" on={() => app.open('pause')} icon={<Menu />} dot={dirty} />
      </div>
      {!h.strategy && !h.panel && !h.plan && (
        <div
          className={'cross' + (h.progress ? ' busy' : '')}
          style={{ '--p': h.progress } as React.CSSProperties}
          aria-hidden
        />
      )}
      {!h.strategy && !h.panel && h.plan && <div className="cross plan" aria-hidden />}
      {!h.panel && !h.plan && !h.strategy && (h.prompt || h.aim) && (
        <div className="aimInfo">
          {h.aim && (
            <span>
              {h.aim.name}
              {h.aim.note && <i>{h.aim.note}</i>}
            </span>
          )}
        </div>
      )}
      {h.prompt && !h.panel && (
        <button className="glass prompt" onClick={() => app.interact()}>
          <kbd>E</kbd> {h.prompt.label}
        </button>
      )}
      {!locked && !h.panel && !ask && !h.touch && <div className="glass look">Click to look around</div>}
      {h.edge && !h.panel && !h.strategy && (
        <button className="glass edge" onClick={() => app.askLeave()}>
          <MapIcon /> The valley ends here. Travel on the map of India
        </button>
      )}
      {h.plan && <PlanCard app={app} />}
      {!h.strategy && <Vitals app={app} />}
      {!h.strategy && <Hotbar app={app} />}
      <Toasts />
      {h.strategy && !h.panel && !h.plan && <Strategy app={app} />}
      {h.panel && (
        <Sheet app={app} panel={h.panel}>
          {h.panel === 'bag' ? (
            <Bag app={app} />
          ) : h.panel === 'plans' ? (
            <Plans app={app} />
          ) : h.panel === 'talk' ? (
            <Talk app={app} id={h.about!} />
          ) : h.panel === 'store' ? (
            <Store app={app} />
          ) : h.panel === 'farm' ? (
            <Farm app={app} id={h.about!} />
          ) : h.panel === 'market' ? (
            <Market app={app} />
          ) : (
            <Pause app={app} />
          )}
        </Sheet>
      )}
      {h.touch && !h.panel && !h.strategy && <Touch app={app} />}
    </>
  )
}
function Tool({
  label,
  k,
  on,
  active,
  icon,
  dot,
}: {
  label: string
  k: string
  on: () => void
  active?: boolean
  icon: ReactNode
  dot?: boolean
}) {
  return (
    <button
      className="glass tool"
      aria-label={label}
      title={label + ' (' + k + ')'}
      aria-pressed={!!active}
      onClick={on}
    >
      {icon}
      <kbd>{k}</kbd>
      {dot && <i className="dot" title="Unsaved changes" />}
    </button>
  )
}
/** Modal sheet: focus goes in, Tab stays in, Escape and the close button leave. */
function Sheet({ app, panel, children }: { app: App; panel: Panel; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    ;(el.querySelector<HTMLElement>('.sheetBody button:not(:disabled), .sheetBody select') || el).focus({
      preventScroll: true,
    })
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), select, input, summary, a')],
        i = all.indexOf(document.activeElement as HTMLElement)
      if ((e.shiftKey && i <= 0) || (!e.shiftKey && i === all.length - 1)) {
        e.preventDefault()
        all[e.shiftKey ? all.length - 1 : 0]?.focus()
      }
    }
    el.addEventListener('keydown', key)
    return () => el.removeEventListener('keydown', key)
  }, [panel])
  return (
    <div className="sheetWrap" onPointerDown={(e) => e.target === e.currentTarget && app.close()}>
      <div
        className={'glass sheet ' + panel}
        role="dialog"
        aria-modal="true"
        aria-label={titles[panel]}
        ref={ref}
        tabIndex={-1}
      >
        <div className="panelHead">
          <h2>{titles[panel]}</h2>
          <button aria-label={'Close ' + titles[panel].toLowerCase()} onClick={() => app.close()}>
            <X size={18} />
          </button>
        </div>
        <div className="sheetBody">{children}</div>
      </div>
    </div>
  )
}
function Hotbar({ app }: { app: App }) {
  useHud((h) => h.rev)
  const { slots, selected } = app.session.kit,
    held = slots[selected]
  return (
    <div className="hot">
      {held && (
        <div className="heldName" key={held.item}>
          {itemName(held.item)}
        </div>
      )}
      <div className="glass hotbar" role="toolbar" aria-label="Hotbar">
        {slots.slice(0, hotbarSize).map((a, i) => (
          <button
            key={i}
            aria-pressed={i === selected}
            aria-label={'Slot ' + (i + 1) + (a ? ', ' + a.n + ' ' + itemName(a.item) : ', empty')}
            onClick={() => app.select(i)}
          >
            <SlotFace app={app} i={i} />
            <kbd>{i + 1}</kbd>
          </button>
        ))}
      </div>
    </div>
  )
}
export function SlotFace({ app, i }: { app: App; i: number }) {
  const a = app.session.kit.slots[i]
  if (!a) return null
  const max = durability[a.item]
  return (
    <>
      <Icon item={a.item} app={app} />
      {a.n > 1 && <b>{a.n}</b>}
      {max && !!a.wear && (
        <i className="wear">
          <i style={{ width: 100 - (a.wear / max) * 100 + '%' }} />
        </i>
      )}
    </>
  )
}
function Vitals({ app }: { app: App }) {
  useHud((h) => h.rev)
  const { rules, health, stamina, hunger } = app.session.kit
  if (rules !== 'survival') return null
  return (
    <div className="glass vitals">
      {(
        [
          ['Health', health, <Heart key="h" />],
          ['Stamina', stamina, <Zap key="s" />],
          ['Hunger', hunger, <Utensils key="u" />],
        ] as const
      ).map(([name, v, i]) => (
        <span
          key={name}
          role="meter"
          aria-label={name}
          aria-valuenow={Math.round(v)}
          aria-valuemin={0}
          aria-valuemax={100}
          className={v < 25 ? 'low' : ''}
        >
          {i}
          <i>
            <i style={{ width: v + '%' }} />
          </i>
        </span>
      ))}
    </div>
  )
}
function Toasts() {
  const toasts = useHud((h) => h.toasts)
  return (
    <div className="toasts" role="log" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={'glass toast ' + t.tone}>
          {t.text}
        </div>
      ))}
    </div>
  )
}
/** Cost, effect and any refusal, all visible before the player commits. */
function PlanCard({ app }: { app: App }) {
  const { plan, site, touch } = useHud()
  useHud((h) => h.rev)
  if (!plan) return null
  const farm = plan.kind === 'farm',
    rule = plan.kind === 'farm' ? undefined : buildings[plan.kind],
    key = farm ? 'farm' : rule?.project
  return (
    <div className="glass planCard">
      <div className="planHead">
        {farm ? <Wheat /> : <Box />}
        <h2>{farm ? 'Farm plot · 3 × 3' : rule!.name}</h2>
      </div>
      {farm ? (
        <p className="tiny">
          <Droplets /> Level soil within five steps of open water. Tilling wears the hoe.
        </p>
      ) : (
        <Needs needs={rule!.needs} app={app} />
      )}
      {key ? (
        <Terms k={key} app={app} />
      ) : (
        <p className="tiny">A physical structure. The national economy does not change.</p>
      )}
      <p className={'verdict ' + (site ? (site.ok ? 'ok' : 'bad') : '')} role="status">
        {site ? (site.ok ? 'This spot works' : site.reason) : 'Aim at the ground nearby'}
      </p>
      <div className="row">
        <button className="action primary" disabled={!site?.ok} onClick={() => app.confirmPlan()}>
          Confirm
        </button>
        {!farm && (
          <button className="action" onClick={() => app.rotate()}>
            <RotateCw />
            Turn
          </button>
        )}
        <button className="action" onClick={() => app.cancelPlan()}>
          Cancel
        </button>
      </div>
      {!touch && <p className="tiny keys">Click to confirm{farm ? '' : ' · R to turn'} · B to cancel</p>}
    </div>
  )
}
/** The real project terms and the exact values it would change in this game. */
export function Terms({ k, app }: { k: Project; app: App }) {
  const [name, cost] = projects[k],
    { rows, reason } = app.session.preview(k)
  return (
    <div className="terms">
      <span>
        Civic project <b>{name}</b> · {cost} treasury
      </span>
      {rows.map(([label, a, b]) => (
        <span key={label} className="change">
          {label} <b>{a}</b> → <b>{b}</b>
        </span>
      ))}
      {reason && <span className="short">{reason}</span>}
    </div>
  )
}
/** Movement stick and action buttons for touch screens. Looking uses a drag anywhere else. */
function Touch({ app }: { app: App }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 }),
    id = useRef<number>(undefined)
  const { plan, prompt } = useHud()
  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return
    const r = e.currentTarget.getBoundingClientRect(),
      half = r.width / 2
    let x = (e.clientX - r.left - half) / (half * 0.72),
      y = (e.clientY - r.top - half) / (half * 0.72)
    const n = Math.hypot(x, y)
    if (n > 1) {
      x /= n
      y /= n
    }
    setKnob({ x, y })
    app.setStick(Math.abs(x) < 0.12 ? 0 : x, Math.abs(y) < 0.12 ? 0 : -y)
  }
  const end = () => {
    id.current = undefined
    setKnob({ x: 0, y: 0 })
    app.setStick(0, 0)
  }
  useEffect(() => () => app.setStick(0, 0), [app])
  const hold = (key: 'gather' | 'jump') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      app.hold(key, true)
    },
    onPointerUp: () => app.hold(key, false),
    onPointerCancel: () => app.hold(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })
  return (
    <>
      <div
        className="stick"
        aria-label="Movement stick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          id.current = e.pointerId
          move(e)
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <i style={{ transform: `translate(${knob.x * 36}px, ${knob.y * 36}px)` }} />
      </div>
      {!plan && (
        <div className="touchActs">
          <button className="glass" {...hold('jump')}>
            Jump
          </button>
          <button className="glass" disabled={!prompt} onClick={() => app.interact()}>
            Use
          </button>
          <button className="glass big" {...hold('gather')}>
            <Hand />
            Gather
          </button>
          <button className="glass" onClick={() => app.placeNow()}>
            Place
          </button>
        </div>
      )}
    </>
  )
}
