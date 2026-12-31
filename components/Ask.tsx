import { useEffect, useRef } from 'react'
import { useAtlas } from '../lib/store'
/** One decision dialog for both views. Escape always takes the safe option. */
export default function AskDialog() {
  const { ask, patch } = useAtlas(),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ask) return
    const back = document.activeElement as HTMLElement | null
    ref.current?.querySelector('button')?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        patch({ ask: undefined })
      } else if (e.key === 'Tab') {
        const all = [...ref.current!.querySelectorAll('button')],
          i = all.indexOf(document.activeElement as HTMLButtonElement)
        e.preventDefault()
        all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus()
      }
    }
    window.addEventListener('keydown', key, true)
    return () => {
      window.removeEventListener('keydown', key, true)
      if (back?.isConnected) back.focus({ preventScroll: true })
    }
  }, [ask, patch])
  if (!ask) return null
  return (
    <div className="askWrap">
      <div
        className="glass ask"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="askTitle"
        aria-describedby="askBody"
        ref={ref}
      >
        <h2 id="askTitle">{ask.title}</h2>
        <p id="askBody">{ask.body}</p>
        <div className="askRow">
          {ask.options.map((o) => (
            <button
              key={o.label}
              className={'action' + (o.danger ? ' danger' : '')}
              onClick={() => {
                patch({ ask: undefined })
                o.run?.()
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
