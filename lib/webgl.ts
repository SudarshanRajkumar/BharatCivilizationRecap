let known: boolean | undefined
/** The walkable world needs WebGL 2. The atlas and the strategy game do not. */
export function hasWebGL2() {
  if (known !== undefined) return known
  if (typeof document === 'undefined') return false
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return (known = !!gl)
}
export const no3d =
  'The walkable 3D world needs WebGL 2, which this browser does not provide. The map and the strategy game work as usual.'
