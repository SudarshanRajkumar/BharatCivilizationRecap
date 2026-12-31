import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  LinearFilter,
  Mesh,
  MeshLambertMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from 'three'
import type { Profile } from '../../lib/world/places'
import type { Role } from '../../lib/world/rules'
type Part = [w: number, h: number, d: number, x: number, y: number, z: number, color: number]
/** Merges coloured boxes into one geometry. */
export function boxes(parts: Part[]) {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    idx: number[] = []
  const c = new Color()
  for (const [w, h, d, x, y, z, color] of parts) {
    const g = new BoxGeometry(w, h, d),
      base = pos.length / 3,
      p = g.getAttribute('position'),
      n = g.getAttribute('normal')
    c.set(color)
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z)
      nor.push(n.getX(i), n.getY(i), n.getZ(i))
      col.push(c.r, c.g, c.b)
    }
    for (const i of g.getIndex()!.array) idx.push(base + i)
    g.dispose()
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  out.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  out.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  out.setIndex(idx)
  return out
}
const skin = [0x9a6a48, 0x8a5a3c, 0xb07c56, 0x7c5036],
  hair = 0x231a18
// Everyday working clothes in regional colour families. Not copies of any ceremonial textile.
const cloth: Record<string, [shirt: number, wrap: number, trim: number][]> = {
  valley: [
    [0xe9e2cf, 0xf0ead8, 0xb5483a],
    [0x7f3f5f, 0xb4506a, 0xe3c168],
    [0x3f6f63, 0xe6dfca, 0xd99a4a],
    [0xc9803c, 0x5b3b62, 0xe8d9a8],
  ],
  ridge: [
    [0x2b2a30, 0x8c2f2c, 0xe5ded0],
    [0x5a2b2d, 0x26262c, 0xc9a24a],
    [0x2f4a44, 0x2b2a30, 0xb23a32],
    [0xb9b1a0, 0x732a2a, 0x2b2a30],
  ],
  other: [
    [0xe7dcc4, 0xede6d6, 0xc7702f],
    [0xc4612f, 0x7a2f3c, 0xf0c66a],
    [0x2f6d74, 0xe7e0cf, 0xc9a24a],
    [0xd9a441, 0x3d5a80, 0xf2e8cf],
  ],
}
const material = () => new MeshLambertMaterial({ vertexColors: true })
export class Figure {
  readonly group = new Group()
  private limbs: Mesh[] = []
  private body: Mesh
  private tool?: Mesh
  private swing = 0
  private mat = material()
  label?: Label
  constructor(id: number, profile: Profile, role: Role | 'player') {
    const sets = cloth[profile] || cloth.other
    const [shirt, wrap, trim] = role === 'player' ? [0x2f4a7a, 0xe8dfc8, 0xe0a845] : sets[id % sets.length]
    const face = skin[id % skin.length],
      long = id % 2 === 1
    const body: Part[] = [
      [0.44, 0.54, 0.25, 0, 0.95, 0, shirt],
      [0.46, 0.07, 0.27, 0, 0.7, 0, trim],
      [0.47, long ? 0.46 : 0.26, 0.28, 0, long ? 0.46 : 0.56, 0, wrap],
      [0.12, 0.08, 0.12, 0, 1.25, 0, face],
      [0.29, 0.29, 0.28, 0, 1.43, 0, face],
      [0.31, 0.1, 0.3, 0, 1.6, 0.01, hair],
      [0.31, 0.2, 0.08, 0, 1.47, 0.14, hair],
      [0.045, 0.045, 0.02, -0.07, 1.45, -0.145, 0x1c1512],
      [0.045, 0.045, 0.02, 0.07, 1.45, -0.145, 0x1c1512],
      [0.1, 0.5, 0.26, -0.13, 0.96, -0.005, trim],
    ]
    if (role === 'farmer' || role === 'gatherer')
      body.push([0.52, 0.045, 0.52, 0, 1.64, 0, 0xd2b071], [0.28, 0.1, 0.28, 0, 1.7, 0, 0xc09a58])
    else if (role === 'guard' || id % 3 === 0) body.push([0.34, 0.12, 0.33, 0, 1.62, 0, trim])
    this.body = this.add(boxes(body), 0, 0)
    for (const side of [-1, 1])
      this.limbs.push(
        this.add(
          boxes([
            [0.15, 0.6, 0.17, 0, -0.3, 0, long ? face : wrap],
            [0.16, 0.07, 0.23, 0, -0.585, -0.03, 0x4a3426],
          ]),
          side * 0.11,
          0.62
        )
      )
    for (const side of [-1, 1])
      this.limbs.push(
        this.add(
          boxes([
            [0.12, 0.26, 0.15, 0, -0.12, 0, shirt],
            [0.1, 0.28, 0.12, 0, -0.38, 0, face],
          ]),
          side * 0.29,
          1.19
        )
      )
    if (role !== 'player' && role !== 'teacher' && role !== 'healer' && role !== 'merchant') {
      const blade: Part =
        role === 'farmer'
          ? [0.05, 0.05, 0.26, 0, -0.5, -0.5, 0x8c9094]
          : role === 'guard'
            ? [0.06, 0.2, 0.05, 0, -0.5, -0.98, 0x8c9094]
            : [0.05, 0.2, 0.14, 0, -0.52, -0.5, 0x8c9094]
      this.tool = new Mesh(
        boxes([[0.045, 0.045, role === 'guard' ? 1.7 : 0.95, 0, -0.5, -0.1, 0x7d5a38], blade]),
        this.mat
      )
      this.limbs[3].add(this.tool)
      this.tool.castShadow = true
    }
  }
  private add(g: BufferGeometry, x: number, y: number) {
    const m = new Mesh(g, this.mat)
    m.position.set(x, y, 0)
    m.castShadow = true
    this.group.add(m)
    return m
  }
  /** moving is walking speed as a share of normal pace. */
  animate(dt: number, moving: number, working: boolean) {
    this.swing += dt * (moving ? 9 * Math.max(0.6, moving) : working ? 6 : 1.6)
    const s = Math.sin(this.swing),
      [l, r, a, b] = this.limbs
    const ease = (m: Mesh, to: number) => (m.rotation.x += (to - m.rotation.x) * Math.min(1, dt * 14))
    ease(l, moving ? s * 0.62 : 0)
    ease(r, moving ? -s * 0.62 : 0)
    ease(a, moving ? -s * 0.5 : working ? 0.5 + s * 0.12 : s * 0.03)
    ease(b, moving ? s * 0.4 : working ? 0.9 + s * 0.55 : -s * 0.03)
    this.body.rotation.x += ((working && !moving ? -0.16 : 0) - this.body.rotation.x) * Math.min(1, dt * 8)
  }
  dispose() {
    this.group.traverse((o) => o instanceof Mesh && o.geometry.dispose())
    this.mat.dispose()
    this.label?.dispose()
    this.group.removeFromParent()
  }
}
/** A small text plate that faces the camera. */
export class Label {
  readonly sprite: Sprite
  private canvas = document.createElement('canvas')
  private map: CanvasTexture
  private text = ''
  constructor(readonly width = 2.6) {
    this.canvas.width = 384
    this.canvas.height = 96
    this.map = new CanvasTexture(this.canvas)
    this.map.colorSpace = SRGBColorSpace
    this.map.minFilter = LinearFilter
    this.map.generateMipmaps = false
    this.sprite = new Sprite(
      new SpriteMaterial({ map: this.map, transparent: true, depthWrite: false, fog: false })
    )
    this.sprite.scale.set(width, width / 4, 1)
    this.sprite.renderOrder = 8
  }
  set(title: string, note = '', tone = '#f3d58f') {
    const key = title + '|' + note + tone
    if (key === this.text) return
    this.text = key
    const c = this.canvas.getContext('2d')!
    c.clearRect(0, 0, 384, 96)
    c.textAlign = 'center'
    c.font = '600 33px "Source Sans 3 Variable", Arial, sans-serif'
    const size = (t: string, f: string) => ((c.font = f), c.measureText(t).width)
    const f1 = '650 33px "Source Sans 3 Variable", Arial, sans-serif',
      f2 = '500 24px "Source Sans 3 Variable", Arial, sans-serif'
    let short = note
    while (short && size(short, f2) > 350) short = short.slice(0, -2)
    if (short !== note) short += '…'
    const w = Math.min(380, Math.max(size(title, f1), short ? size(short, f2) : 0) + 32),
      h = note ? 80 : 48
    c.fillStyle = '#0c1926d9'
    c.beginPath()
    c.roundRect(192 - w / 2, 92 - h, w, h, 10)
    c.fill()
    c.fillStyle = tone
    c.font = f1
    c.fillText(title, 192, note ? 46 : 80)
    if (note) {
      c.fillStyle = '#e6e2d6'
      c.font = f2
      c.fillText(short, 192, 78)
    }
    this.map.needsUpdate = true
  }
  /** Overhead plates draw over roofs. At ground level they hide behind walls like anything else. */
  over(on: boolean) {
    this.sprite.material.depthTest = !on
  }
  dispose() {
    this.map.dispose()
    this.sprite.material.dispose()
    this.sprite.removeFromParent()
  }
}
