import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { exitWorld } from '../lib/controller'
import { hasWebGL2, no3d } from '../lib/webgl'
/** Loads the 3D bundle on first entry only. Any failure leaves the atlas and the game usable. */
export default function WorldGate() {
  const [View, setView] = useState<ComponentType>(),
    [failed, setFailed] = useState(''),
    [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!hasWebGL2()) return setFailed(no3d)
    let alive = true
    setFailed('')
    import('./world/WorldView')
      .then((m) => alive && setView(() => m.default))
      .catch(
        () =>
          alive &&
          setFailed('The 3D view could not be loaded. Your game is unchanged and the map still works.')
      )
    return () => {
      alive = false
    }
  }, [attempt])
  if (failed) return <Failed text={failed} retry={hasWebGL2() ? () => setAttempt(attempt + 1) : undefined} />
  if (!View)
    return (
      <div className="worldLoad">
        <p>Opening the 3D world…</p>
      </div>
    )
  return (
    <Catch key={attempt} onRetry={() => setAttempt(attempt + 1)}>
      <View />
    </Catch>
  )
}
function Failed({ text, retry }: { text: string; retry?: () => void }) {
  return (
    <div className="worldLoad" role="alert">
      <h2>3D view unavailable</h2>
      <p>{text}</p>
      <div className="row">
        <button className="action primary" autoFocus onClick={exitWorld}>
          Return to the map
        </button>
        {retry && (
          <button className="action" onClick={retry}>
            Try again
          </button>
        )}
      </div>
    </div>
  )
}
class Catch extends Component<{ children: ReactNode; onRetry: () => void }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    return this.state.error ? (
      <Failed
        text="The 3D view stopped working. Your game is still in memory, so you can save it from the map."
        retry={this.props.onRetry}
      />
    ) : (
      this.props.children
    )
  }
}
