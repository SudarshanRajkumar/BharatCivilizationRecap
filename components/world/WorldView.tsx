import { useEffect, useRef, useState } from 'react'
import { useAtlas } from '../../lib/store'
import { exitWorld } from '../../lib/controller'
import { App } from './app'
import { useHud } from './hud'
import { Overlay } from './Overlay'
/** Mounts the canvas and one App. Everything the App opened is closed again on unmount. */
export default function WorldView() {
  const host = useRef<HTMLDivElement>(null),
    [app, setApp] = useState<App>(),
    [broken, setBroken] = useState<Error>()
  const { ready, loading } = useHud()
  useEffect(() => {
    const { campaign, worldId } = useAtlas.getState(),
      state = campaign && worldId ? campaign.worlds[worldId] : undefined
    if (!campaign || !state || !host.current) return exitWorld()
    // A fresh canvas per visit: a released graphics context cannot be used again.
    const canvas = document.createElement('canvas')
    canvas.className = 'worldCanvas'
    canvas.tabIndex = 0
    canvas.setAttribute(
      'aria-label',
      state.meta.name + ' 3D world. Press Escape for the menu and the list of controls.'
    )
    host.current.append(canvas)
    let a: App | undefined
    try {
      a = new App(host.current, canvas, state, campaign.kit)
      setApp(a)
      canvas.focus({ preventScroll: true })
    } catch (e) {
      canvas.remove()
      setBroken(e as Error)
    }
    return () => {
      a?.dispose()
      canvas.remove()
      setApp(undefined)
    }
  }, [])
  if (broken) throw broken
  return (
    <div className="world">
      <div ref={host} className="worldHost" />
      {app && <Overlay app={app} />}
      {!ready && (
        <div className="worldLoad" aria-live="polite">
          <p>Shaping the land…</p>
          <div className="bar">
            <i style={{ width: Math.round(loading * 100) + '%' }} />
          </div>
        </div>
      )}
    </div>
  )
}
