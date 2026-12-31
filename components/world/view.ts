import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataArrayTexture,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Fog,
  FrontSide,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  NearestFilter,
  NearestMipmapLinearFilter,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  UnsignedByteType,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { B, blocks, textures } from '../../lib/world/blocks'
import { chunk, height, span, type XYZ } from '../../lib/world/generate'
import { bearings } from '../../lib/world/dem'
import { mesh, unit, type Batch } from '../../lib/world/mesh'
import { noise, rand } from '../../lib/world/noise'
import { eye, raycast, type Hit } from '../../lib/world/physics'
import { shapes } from '../../lib/world/places'
import { rotated, template } from '../../lib/world/structures'
import { buildings, itemBlock, type Item } from '../../lib/world/rules'
import type { Plan, Session } from '../../lib/world/session'
import { boxes, Figure, Label } from './figures'
import { paint, size } from './textures'
import type { Quality, Stats } from './hud'
/** Active radius in chunks, resolution cap, shadow map and mesh time per frame. */
export const presets: Record<Quality, { radius: number; ratio: number; shadow: number; budget: number }> = {
  light: { radius: 4, ratio: 0.8, shadow: 0, budget: 6 },
  balanced: { radius: 6, ratio: 1.5, shadow: 2048, budget: 6 },
  high: { radius: 8, ratio: 2, shadow: 4096, budget: 8 },
}
type ChunkView = { group: Group; x: number; z: number; dirty: boolean }
export type Frame = {
  strategy: boolean
  /** Block under the crosshair and the cell a block would go into. */
  hit?: Hit
  cell?: XYZ
  cellOk: boolean
  progress: number
  plan?: Plan
  held?: Item
  busyHands: boolean
}
type Sky = [
  hour: number,
  top: number,
  low: number | 0,
  sun: number,
  power: number,
  fill: number,
  glow: number,
]
const skies: Sky[] = [
  [0, 0x0f1b40, 0x26375c, 0x9db2ea, 0.6, 1.35, 2.6],
  [4.8, 0x18224e, 0x4a466a, 0x9db2ea, 0.55, 1.35, 2.6],
  [6, 0x6c92bd, 0xf3c3a0, 0xffbe8a, 1.6, 2.1, 1],
  [7.4, 0x5c9dd3, 0, 0xffe4c2, 2.5, 2.75, 0.15],
  [12, 0x4a94d6, 0, 0xfff5e4, 2.8, 2.95, 0.1],
  [16.4, 0x5796cd, 0, 0xffe6c0, 2.55, 2.75, 0.15],
  [18, 0x6883b6, 0xf3b088, 0xffab70, 1.8, 2.05, 1],
  [19.3, 0x2b3768, 0x7a6380, 0xaab0e0, 0.65, 1.5, 2.4],
  [21, 0x0f1b40, 0x26375c, 0x9db2ea, 0.6, 1.35, 2.6],
  [24, 0x0f1b40, 0x26375c, 0x9db2ea, 0.6, 1.35, 2.6],
]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

export class View {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(72, 1, 0.08, 1200)
  /** Where the overhead camera looks. */
  readonly target = new Vector3()
  onLost?: () => void
  private chunks = new Map<string, ChunkView>()
  private order: [number, number][] = []
  private preset = presets.balanced
  private uniforms = {
    uAtlas: { value: null as DataArrayTexture | null },
    uTime: { value: 0 },
    uGlow: { value: 0 },
    uSky: { value: new Color() },
    uBox: { value: [0, 0, 0, 0] },
  }
  private solid = this.material('solid')
  private leaf = this.material('leaf')
  private plant = this.material('plant')
  private water = this.waterMaterial()
  private sun = new DirectionalLight(0xffffff, 3)
  private fill = new HemisphereLight(0xffffff, 0xb09c7c, 1.8)
  private sky: Mesh<SphereGeometry, ShaderMaterial>
  private ridges: Mesh<BufferGeometry, MeshBasicMaterial>[] = []
  private far: Mesh
  private clouds: InstancedMesh
  private rain: LineSegments
  private figures = new Map<number, { f: Figure; role: string }>()
  private plates = new Map<string, Label>()
  private player: Figure
  private frameBox: LineSegments
  private face: Mesh<PlaneGeometry, MeshBasicMaterial>
  private crack: Mesh<BoxGeometry, MeshBasicMaterial>
  private ghostCell: Mesh<BoxGeometry, MeshBasicMaterial>
  private ghost: InstancedMesh
  private footprint: InstancedMesh
  private shownPlan?: Plan
  private hand = new Group()
  private handItem?: Item | 'none'
  private handMesh?: Mesh
  private swing = 0
  private lamps: PointLight[] = []
  private lampTimer = 0
  private season = ''
  private viewY = NaN
  private blend = 0
  private frame = 0
  private times: number[] = []
  private observer: ResizeObserver
  private lost = (e: Event) => {
    e.preventDefault()
    this.onLost?.()
  }
  private fogLow = new Color()
  private top = new Color()
  private haze: Color
  constructor(
    readonly host: HTMLElement,
    readonly canvas: HTMLCanvasElement,
    readonly session: Session,
    quality: Quality
  ) {
    const r = (this.renderer = new WebGLRenderer({
      canvas,
      antialias: quality !== 'light',
      powerPreference: 'high-performance',
    }))
    r.toneMapping = NeutralToneMapping
    r.toneMappingExposure = 1.02
    r.shadowMap.type = PCFShadowMap
    r.shadowMap.autoUpdate = false
    canvas.addEventListener('webglcontextlost', this.lost)
    const shape = shapes[session.state.meta.profile]
    this.haze = new Color().setRGB(shape.haze[0], shape.haze[1], shape.haze[2], SRGBColorSpace)
    this.scene.fog = new Fog(0xffffff, 40, 330)
    this.scene.add(this.sun, this.sun.target, this.fill, new AmbientLight(0xffffff, 0.12), this.camera)
    this.sky = this.makeSky()
    this.makeRidges()
    this.far = this.makeFar()
    this.clouds = this.makeClouds()
    this.rain = this.makeRain()
    this.player = new Figure(1, session.state.meta.profile, 'player')
    this.scene.add(this.player.group)
    const basic = (color: number, opacity: number) =>
      new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false })
    this.frameBox = new LineSegments(
      new EdgesGeometry(new BoxGeometry(1.006, 1.006, 1.006)),
      new LineBasicMaterial({ color: 0x16202a, transparent: true, opacity: 0.75, fog: false })
    )
    this.face = new Mesh(new PlaneGeometry(1, 1), basic(0xffe6a8, 0.24))
    this.crack = new Mesh(new BoxGeometry(1.01, 1.01, 1.01), basic(0x120c08, 0))
    this.ghostCell = new Mesh(new BoxGeometry(0.98, 0.98, 0.98), basic(0xffe6a8, 0.22))
    this.ghost = new InstancedMesh(new BoxGeometry(0.94, 0.94, 0.94), basic(0xffffff, 0.34), 1200)
    this.footprint = new InstancedMesh(
      new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2),
      basic(0xffffff, 0.5),
      200
    )
    this.ghost.frustumCulled = this.footprint.frustumCulled = false
    for (const o of [this.frameBox, this.face, this.crack, this.ghostCell, this.ghost, this.footprint]) {
      o.visible = false
      this.scene.add(o)
    }
    this.camera.add(this.hand)
    this.hand.position.set(0.42, -0.4, -0.72)
    for (let i = 0; i < 3; i++) {
      const l = new PointLight(0xffb65e, 0, 15, 1.7)
      this.lamps.push(l)
      this.scene.add(l)
    }
    this.paintBlocks()
    this.setQuality(quality)
    session.world.onChange = (x, z) => this.touch(x, z)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(host)
    this.resize()
  }
  // ---------------------------------------------------------------- materials
  private paintBlocks() {
    const s = this.session.season
    if (s === this.season) return
    this.season = s
    const data = paint(shapes[this.session.state.meta.profile], s)
    this.uniforms.uAtlas.value?.dispose()
    const t = new DataArrayTexture(data, size, size, textures.length)
    t.format = RGBAFormat
    t.type = UnsignedByteType
    t.colorSpace = SRGBColorSpace
    t.magFilter = NearestFilter
    t.minFilter = NearestMipmapLinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
    this.uniforms.uAtlas.value = t
  }
  private material(kind: 'solid' | 'leaf' | 'plant') {
    const m = new MeshLambertMaterial({ vertexColors: true, side: kind === 'solid' ? FrontSide : DoubleSide })
    const u = this.uniforms,
      cut = kind !== 'solid',
      lantern = textures.indexOf('lantern')
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uAtlas: u.uAtlas, uTime: u.uTime, uGlow: u.uGlow })
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec2 aData;\nvarying float vLayer;\nvarying vec2 vTile;\nuniform float uTime;'
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vLayer = aData.x; vTile = uv;
          if (aData.y > 0.0) {
            vec4 w = modelMatrix * vec4(position, 1.0);
            float g = sin(uTime * 1.5 + w.x * 0.6 + w.z * 0.5) + 0.5 * sin(uTime * 2.7 + w.x * 1.4 + w.y);
            transformed.x += g * 0.07 * aData.y;
            transformed.z += g * 0.045 * aData.y;
          }`
        )
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform highp sampler2DArray uAtlas;\nuniform float uGlow;\nvarying float vLayer;\nvarying vec2 vTile;'
        )
        .replace(
          '#include <map_fragment>',
          `vec4 tile = texture(uAtlas, vec3(vTile, floor(vLayer + 0.5))${cut ? ', -0.7' : ''});
          ${cut ? 'if (tile.a < 0.42) discard;' : ''}
          diffuseColor.rgb *= tile.rgb;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `if (abs(vLayer - ${lantern}.0) < 0.5) totalEmissiveRadiance += tile.rgb * uGlow;`
        )
    }
    m.customProgramCacheKey = () => 'block-' + kind
    return m
  }
  private waterMaterial() {
    const m = new MeshPhongMaterial({
      color: 0x3f8a8c,
      transparent: true,
      opacity: 0.8,
      shininess: 150,
      specular: 0x9a9484,
      depthWrite: false,
    })
    const u = this.uniforms
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: u.uTime, uSky: u.uSky })
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec2 aData;\nvarying vec3 vSpot;\nvarying float vSheet;\nuniform float uTime;'
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 spot = modelMatrix * vec4(position, 1.0);
          vSpot = spot.xyz; vSheet = aData.x;
          if (aData.y > 0.0) transformed.y += sin(uTime * 1.3 + spot.x * 0.8 + spot.z * 0.6) * 0.035;`
        )
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;\nuniform vec3 uSky;\nvarying vec3 vSpot;\nvarying float vSheet;'
        )
        .replace(
          '#include <normal_fragment_maps>',
          `vec2 q = floor(vSpot.xz * 8.0) / 8.0;
          float flow = vSheet > 0.5 ? 0.15 : 1.0;
          vec3 ripple = vec3(
            sin(q.x * 2.1 + q.y * 1.3 - uTime * 1.6 * flow) * 0.05 + sin(q.x * 5.3 + uTime * 2.1 * flow) * 0.03, 1.0,
            cos(q.y * 2.4 - q.x * 0.7 - uTime * 2.4 * flow) * 0.06 + sin(q.y * 6.1 - uTime * 3.0 * flow) * 0.035);
          normal = normalize((viewMatrix * vec4(normalize(ripple), 0.0)).xyz);
          if (vSheet > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.36, 0.30), 0.55);
          else diffuseColor.rgb += smoothstep(0.93, 1.0, sin(q.y * 1.7 - uTime * 1.5 + sin(q.x * 2.6) * 0.9) * 0.5 + 0.5) * 0.045;`
        )
        .replace(
          '#include <opaque_fragment>',
          `float rim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.6);
          outgoingLight = mix(outgoingLight, uSky, rim * 0.72);
          diffuseColor.a = mix(diffuseColor.a, 0.97, rim);
          #include <opaque_fragment>`
        )
    }
    m.customProgramCacheKey = () => 'water'
    return m
  }
  // ---------------------------------------------------------------- distance
  private makeSky() {
    const m = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new Color() },
        low: { value: new Color() },
        sun: { value: new Vector3(0, 1, 0) },
        warm: { value: new Color() },
        night: { value: 0 },
      },
      vertexShader:
        'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w * 0.99999; }',
      fragmentShader: `varying vec3 vDir; uniform vec3 top, low, sun, warm; uniform float night;
        float cell(vec3 p){ return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.7))) * 43758.5453); }
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 c = mix(low, top, pow(h, 0.52));
          float s = max(0.0, dot(d, sun));
          c += warm * (pow(s, 7.0) * 0.16 + pow(s, 90.0) * 0.3 + smoothstep(0.9985, 0.9991, s) * 1.6) * (1.0 - night * 0.6);
          if (night > 0.02 && d.y > 0.02) c += vec3(0.8, 0.86, 1.0) * step(0.9972, cell(d * 170.0)) * night * h * 1.4;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const s = new Mesh(new SphereGeometry(900, 24, 14), m)
    s.renderOrder = -10
    s.frustumCulled = false
    this.scene.add(s)
    return s
  }
  /** Layered skylines shaped by the recorded elevation survey, each at its true compass bearing. */
  private makeRidges() {
    const { terrain, seed } = this.session.state.meta,
      n = bearings * 6
    for (let band = 2; band >= 0; band--) {
      const radius = 420 + band * 70,
        pos: number[] = [],
        idx: number[] = []
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2,
          f = (i / n) * bearings,
          j = Math.floor(f) % bearings,
          t = ease(f - Math.floor(f))
        const slope = lerp(
          terrain.horizon[band * bearings + j] || 0,
          terrain.horizon[band * bearings + ((j + 1) % bearings)] || 0,
          t
        )
        const jag =
          noise(seed + band, i * 0.55, band * 9) * 0.6 + noise(seed + band, i * 0.17, band * 5) * 0.8
        const h =
          22 + (0.018 + Math.min(0.24, slope * 1.25) * (0.62 + jag * 0.5) + jag * 0.012 * (band + 1)) * radius
        pos.push(
          Math.sin(a) * radius,
          -60,
          -Math.cos(a) * radius,
          Math.sin(a) * radius,
          h,
          -Math.cos(a) * radius
        )
        if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
      g.setIndex(idx)
      const m = new Mesh(g, new MeshBasicMaterial({ fog: false, side: DoubleSide, depthWrite: false }))
      m.renderOrder = -9 + (2 - band)
      m.frustumCulled = false
      this.ridges[band] = m
      this.scene.add(m)
    }
  }
  /** A coarse view of the same terrain function beyond the loaded chunks. */
  private makeFar() {
    const g = this.session.gen,
      from = -112,
      to = span + 112,
      s = 4,
      n = (to - from) / s + 1,
      shape = shapes[this.session.state.meta.profile]
    const pos = new Float32Array(n * n * 3),
      col = new Float32Array(n * n * 3),
      idx: number[] = []
    const c = new Color(),
      paints: Record<number, [number, number, number]> = {
        [B.grass]: shape.grass.map((v) => v * 0.6) as [number, number, number],
        [B.drygrass]: [0.55, 0.47, 0.3],
        [B.stone]: [0.45, 0.46, 0.45],
        [B.path]: [0.58, 0.48, 0.34],
        [B.sand]: [0.76, 0.68, 0.5],
        [B.snow]: [0.9, 0.93, 0.95],
        [B.clay]: [0.4, 0.45, 0.42],
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = from + i * s,
          z = from + j * s,
          q = g.column(x, z),
          k = j * n + i
        const wood =
          q.k > 0.05 && q.top !== B.stone && q.top !== B.snow
            ? shape.density * (0.45 + noise(g.seed, x / 23, z / 23, 54))
            : 0
        pos.set(
          [
            x,
            q.wet === B.water ? 18.9 : q.h + 0.3 + (wood > 0.3 ? 2.6 + rand(g.seed, x, z, 91) * 2.2 : 0),
            z,
          ],
          k * 3
        )
        const p =
          q.wet === B.rice
            ? [0.42, 0.54, 0.26]
            : q.wet
              ? [0.37, 0.49, 0.39]
              : paints[q.top] || paints[B.grass]
        c.setRGB(p[0], p[1], p[2], SRGBColorSpace)
        if (wood > 0.12)
          c.lerp(
            new Color().setRGB(
              shape.leaf[0] * 0.44,
              shape.leaf[1] * 0.44,
              shape.leaf[2] * 0.4,
              SRGBColorSpace
            ),
            Math.min(0.85, wood * 1.5)
          )
        c.multiplyScalar(0.9 + rand(g.seed, x, z, 92) * 0.18)
        col.set([c.r, c.g, c.b], k * 3)
        if (i < n - 1 && j < n - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1)
      }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    geo.setAttribute('color', new BufferAttribute(col, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const m = new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      u = this.uniforms
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uBox = u.uBox
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vFlat;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = position.xz;')
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vFlat;\nuniform vec4 uBox;')
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif (vFlat.x > uBox.x && vFlat.y > uBox.y && vFlat.x < uBox.z && vFlat.y < uBox.w) discard;'
        )
    }
    const o = new Mesh(geo, m)
    o.position.y = -0.9
    this.scene.add(o)
    return o
  }
  private makeClouds() {
    const count = 90,
      m = new InstancedMesh(
        new BoxGeometry(1, 1, 1),
        new MeshLambertMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.72,
          fog: false,
          depthWrite: false,
          emissive: 0x556070,
        }),
        count
      )
    const seed = this.session.gen.seed,
      mat = new Matrix4()
    for (let i = 0; i < count; i++) {
      const c = Math.floor(i / 5),
        a = rand(seed, c, 1, 95) * Math.PI * 2,
        r = 60 + rand(seed, c, 2, 95) * 330
      const w = 16 + rand(seed, i, 3, 95) * 26
      mat.makeScale(w, 3 + rand(seed, i, 4, 95) * 4, w * (0.5 + rand(seed, i, 5, 95) * 0.5))
      mat.setPosition(
        Math.cos(a) * r + (rand(seed, i, 6, 95) - 0.5) * 36,
        118 + rand(seed, c, 7, 95) * 26 + (i % 5) * 1.3,
        Math.sin(a) * r + (rand(seed, i, 8, 95) - 0.5) * 26
      )
      m.setMatrixAt(i, mat)
    }
    m.frustumCulled = false
    m.renderOrder = -5
    this.scene.add(m)
    return m
  }
  private makeRain() {
    const n = 900,
      pos = new Float32Array(n * 6)
    for (let i = 0; i < n; i++) {
      const x = (rand(5, i, 1) - 0.5) * 44,
        z = (rand(5, i, 2) - 0.5) * 44,
        y = rand(5, i, 3) * 24
      pos.set([x, y, z, x + 0.05, y - 0.75, z], i * 6)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    const o = new LineSegments(
      g,
      new LineBasicMaterial({ color: 0xc4d6e4, transparent: true, opacity: 0.34, fog: false })
    )
    o.visible = o.frustumCulled = false
    this.scene.add(o)
    return o
  }
  // ---------------------------------------------------------------- chunks
  setQuality(q: Quality) {
    this.preset = presets[q]
    const r = this.preset.radius
    this.order = []
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++) if (Math.hypot(x, z) <= r + 0.5) this.order.push([x, z])
    this.order.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))
    this.sun.castShadow = this.preset.shadow > 0
    this.renderer.shadowMap.enabled = this.preset.shadow > 0
    if (this.preset.shadow) {
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map = null
      this.sun.shadow.mapSize.set(this.preset.shadow, this.preset.shadow)
    }
    for (const m of [this.solid, this.leaf, this.plant, this.water]) m.needsUpdate = true
    this.resize()
  }
  private resize() {
    const w = this.host.clientWidth || 1,
      h = this.host.clientHeight || 1
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.preset.ratio))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.shift = NaN
    this.camera.updateProjectionMatrix()
  }
  private touch(x: number, z: number) {
    for (const dx of [-1, 0, 1])
      for (const dz of [-1, 0, 1]) {
        const c = this.chunks.get(((x + dx) >> 4) + ',' + ((z + dz) >> 4))
        if (c) c.dirty = true
      }
  }
  private geometry(b: Batch) {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(b.position, 3))
    g.setAttribute('normal', new BufferAttribute(b.normal, 3, true))
    g.setAttribute('uv', new BufferAttribute(b.uv, 2))
    g.setAttribute('color', new BufferAttribute(b.color, 3, true))
    g.setAttribute('aData', new BufferAttribute(b.data, 2))
    g.setIndex(new BufferAttribute(b.index, 1))
    g.computeBoundingSphere()
    return g
  }
  private fillChunk(c: ChunkView) {
    this.empty(c)
    const m = mesh(this.session.world, c.x, c.z)
    for (const [key, mat] of [
      ['solid', this.solid],
      ['leaf', this.leaf],
      ['plant', this.plant],
      ['water', this.water],
    ] as const) {
      const b = m[key]
      if (!b) continue
      const o = new Mesh(this.geometry(b), mat as Material)
      o.castShadow = key === 'solid' || key === 'leaf'
      o.receiveShadow = key !== 'water'
      o.matrixAutoUpdate = false
      if (key === 'water') o.renderOrder = 2
      c.group.add(o)
    }
    c.dirty = false
  }
  private empty(c: ChunkView) {
    for (const o of [...c.group.children]) {
      ;(o as Mesh).geometry.dispose()
      c.group.remove(o)
    }
  }
  /** Loads the nearest missing chunks within the time budget. Returns the loaded share. */
  stream(focus: XYZ, budget = this.preset.budget) {
    const fx = Math.floor(focus.x) >> 4,
      fz = Math.floor(focus.z) >> 4,
      began = performance.now()
    let rebuilt = 0
    for (const c of this.chunks.values()) {
      if (!c.dirty) continue
      this.fillChunk(c)
      if (++rebuilt > 5) break
    }
    let have = 0,
      full = 99,
      out = false
    for (const [x, z] of this.order) {
      const cx = fx + x,
        cz = fz + z,
        key = cx + ',' + cz
      if (this.chunks.has(key)) {
        have++
        continue
      }
      if (out || performance.now() - began > budget) {
        out = true
        full = Math.min(full, Math.max(Math.abs(x), Math.abs(z)))
        continue
      }
      const c: ChunkView = { group: new Group(), x: cx, z: cz, dirty: false }
      c.group.position.set(cx * chunk, 0, cz * chunk)
      this.chunks.set(key, c)
      this.scene.add(c.group)
      this.fillChunk(c)
      have++
    }
    const keep = this.preset.radius + 1.6
    for (const [key, c] of this.chunks)
      if (Math.hypot(c.x - fx, c.z - fz) > keep) {
        this.empty(c)
        c.group.removeFromParent()
        this.chunks.delete(key)
      }
    if (this.frame % 600 === 599) this.session.world.trim(fx, fz, this.preset.radius + 4)
    // The coarse terrain hides itself only where every full-detail chunk is present.
    const r = Math.min(full - 1, Math.floor(this.preset.radius * 0.7))
    this.uniforms.uBox.value =
      r < 0 ? [0, 0, 0, 0] : [(fx - r) * 16, (fz - r) * 16, (fx + r + 1) * 16, (fz + r + 1) * 16]
    return have / this.order.length
  }
  // ---------------------------------------------------------------- per frame
  /** Ray from the player's eye, or from the overhead camera through a point on screen. */
  ray(strategy: boolean, px = 0, py = 0): { o: XYZ; d: XYZ; far: number } {
    if (!strategy) return { o: this.session.eye, d: this.session.look, far: 5.6 }
    const v = new Vector3(px, py, 0.5).unproject(this.camera),
      o = this.camera.position
    v.sub(o).normalize()
    return { o: { x: o.x, y: o.y, z: o.z }, d: { x: v.x, y: v.y, z: v.z }, far: 260 }
  }
  get blending() {
    return this.blend > 0 && this.blend < 1
  }
  /** Starts the overhead view already centred on the player. */
  lookFrom(p: XYZ) {
    this.target.set(p.x, p.y, p.z)
  }
  skipTransition(strategy: boolean) {
    this.blend = strategy ? 1 : 0
  }
  private moveCamera(dt: number, strategy: boolean) {
    const s = this.session,
      { player, camera } = s.state,
      a = s.alpha,
      b = s.body
    const x = lerp(s.last.x, b.x, a),
      z = lerp(s.last.z, b.z, a),
      y = lerp(s.last.y, b.y, a)
    if (Number.isNaN(this.viewY) || Math.abs(y - this.viewY) > 2.2) this.viewY = y
    this.viewY += (y - this.viewY) * Math.min(1, dt * (b.grounded ? 16 : 40))
    const pos = new Vector3(x, this.viewY + eye, z),
      dir = new Vector3(s.look.x, s.look.y, s.look.z),
      third = camera.mode === 'third'
    if (third) {
      const back = dir
          .clone()
          .multiplyScalar(-1)
          .add(new Vector3(0, 0.16, 0))
          .normalize(),
        head = pos.clone().add(new Vector3(0, 0.25, 0))
      const wall = raycast(s.world, head, back, 4.6, true)
      pos.copy(head).addScaledVector(back, Math.max(0.35, (wall ? wall.dist : 4.6) - 0.3))
    }
    const look = new Matrix4().lookAt(pos, pos.clone().add(dir), new Vector3(0, 1, 0)),
      quat = new Quaternion().setFromRotationMatrix(look)
    this.blend = Math.max(0, Math.min(1, this.blend + (strategy ? dt : -dt) / 0.95))
    if (this.blend > 0) {
      const { yaw, pitch, dist } = camera,
        up = this.target
          .clone()
          .add(
            new Vector3(
              Math.sin(yaw) * Math.cos(pitch),
              Math.sin(pitch),
              Math.cos(yaw) * Math.cos(pitch)
            ).multiplyScalar(dist)
          )
      up.y = Math.max(up.y, s.world.ground(Math.floor(up.x), Math.floor(up.z)) + 3)
      const q = new Quaternion().setFromRotationMatrix(
          new Matrix4().lookAt(up, this.target, new Vector3(0, 1, 0))
        ),
        t = ease(this.blend)
      pos.lerp(up, t)
      quat.slerp(q, t)
    }
    this.camera.position.copy(pos)
    this.camera.quaternion.copy(quat)
    this.centre(dt)
    const fov = lerp(72, 50, ease(this.blend))
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov = fov
      this.camera.updateProjectionMatrix()
    }
    this.camera.updateMatrixWorld()
    const p = this.player.group
    p.visible = third || this.blend > 0.06
    p.position.set(x, this.viewY, z)
    p.rotation.y = player.yaw
    const speed = Math.hypot(b.vx, b.vz)
    this.player.animate(dt, speed > 0.4 ? speed / 4.5 : 0, false)
    this.hand.visible = !third && this.blend < 0.05
  }
  private shift = 0
  private side = 1
  /** Slides the overhead picture into the space left free by the side panel or the blueprint card. */
  private centre(dt: number) {
    const w = this.host.clientWidth || 1,
      h = this.host.clientHeight || 1,
      small = w <= 680
    this.side += ((this.shownPlan && !small ? -0.92 : 1) - this.side) * Math.min(1, dt * 7)
    const px = Math.round((small ? h * 0.2 : Math.min(180, w * 0.2)) * this.side * ease(this.blend))
    if (px === this.shift) return
    this.shift = px
    if (!px) this.camera.clearViewOffset()
    else this.camera.setViewOffset(w, h, small ? 0 : px, small ? px : 0, w, h)
  }
  private light(dt: number) {
    const h = this.session.hour,
      i = Math.max(0, skies.findIndex((k) => k[0] > h) - 1),
      a = skies[i],
      b = skies[i + 1],
      t = (h - a[0]) / (b[0] - a[0])
    const mixed = (out: Color, x: number, y: number) =>
      out.set(x || 0xffffff).lerp(new Color(y || 0xffffff), t)
    const day = this.haze
    this.top.set(a[1]).lerp(new Color(b[1]), t)
    this.fogLow.copy(a[2] ? new Color(a[2]) : day).lerp(b[2] ? new Color(b[2]) : day, t)
    const wet = this.season === 'wet',
      shower = wet && Math.floor(h * 1.4 + this.session.day) % 3 === 0 && h > 6 && h < 19
    if (wet) {
      this.top.lerp(new Color(0x8696a4), 0.4)
      this.fogLow.lerp(new Color(0xaab8c0), 0.35)
    }
    mixed(this.sun.color, a[3], b[3])
    this.sun.intensity = lerp(a[4], b[4], t) * (shower ? 0.55 : 1)
    this.fill.intensity = lerp(a[5], b[5], t)
    this.fill.color.copy(this.top).lerp(new Color(0xffffff), 0.66)
    this.uniforms.uGlow.value = lerp(a[6], b[6], t)
    const night = Math.max(0, Math.min(1, (h < 12 ? 6 - h : h - 18) / 1.4)),
      up = night > 0.55
    const arc = ((h - 5.4) / 13.2) * Math.PI,
      dir = up
        ? new Vector3(-0.35, 0.8, 0.42)
        : new Vector3(Math.cos(arc), Math.max(0.1, Math.sin(arc)) * 0.95, 0.42)
    dir.normalize()
    const fog = this.scene.fog as Fog
    fog.color.copy(this.fogLow)
    // The haze thins as the camera rises so the whole valley stays readable from above.
    fog.near = lerp(22, 110, this.blend)
    fog.far = lerp(shower ? 190 : 285, 540, this.blend)
    this.uniforms.uSky.value.copy(this.fogLow).lerp(this.top, 0.35)
    const u = this.sky.material.uniforms
    u.top.value.copy(this.top)
    u.low.value.copy(this.fogLow)
    u.sun.value.copy(dir)
    u.warm.value.copy(this.sun.color).multiplyScalar(up ? 0.25 : 1)
    u.night.value = night
    this.sky.position.copy(this.camera.position)
    this.ridges.forEach((r, band) => {
      r.position.set(this.camera.position.x, 0, this.camera.position.z)
      const shade = 1 - night * 0.82
      r.material.color
        .set(band === 0 ? 0x3f6a5c : band === 1 ? 0x4b7280 : 0x5f82a0)
        .multiplyScalar(shade)
        .lerp(this.fogLow, [0.34, 0.54, 0.7][band])
    })
    ;(this.clouds.material as MeshLambertMaterial).opacity = wet ? 0.86 : 0.7
    this.clouds.position.set(
      this.camera.position.x * 0.92 + ((this.uniforms.uTime.value * 0.9) % 240) - 120,
      0,
      this.camera.position.z * 0.92
    )
    this.rain.visible = shower && this.blend < 0.5
    if (this.rain.visible)
      this.rain.position.set(
        this.camera.position.x,
        this.camera.position.y - 8 - ((this.uniforms.uTime.value * 17) % 8),
        this.camera.position.z
      )
    const f = this.blend > 0.5 ? this.target : this.camera.position,
      half = lerp(44, 78, this.blend)
    if (this.preset.shadow) {
      const cam = this.sun.shadow.camera
      if (Math.abs(cam.right - half) > 1) {
        cam.left = cam.bottom = -half
        cam.right = cam.top = half
        cam.near = 1
        cam.far = 320
        cam.updateProjectionMatrix()
        this.sun.shadow.bias = -0.0005
        this.sun.shadow.normalBias = 0.05
      }
      // Snap to whole shadow texels, so edges stay still while walking.
      const texel = (half * 2) / this.preset.shadow,
        side = new Vector3().crossVectors(new Vector3(0, 1, 0), dir).normalize(),
        rise = new Vector3().crossVectors(dir, side),
        c = new Vector3(f.x, 22, f.z)
      const u1 = Math.round(c.dot(side) / texel) * texel - c.dot(side),
        v1 = Math.round(c.dot(rise) / texel) * texel - c.dot(rise)
      c.addScaledVector(side, u1).addScaledVector(rise, v1)
      this.sun.target.position.copy(c)
      this.sun.position.copy(c).addScaledVector(dir, 150)
      if (this.frame % 2 === 0) this.renderer.shadowMap.needsUpdate = true
    } else {
      this.sun.target.position.set(f.x, 22, f.z)
      this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 150)
    }
    this.lampTimer -= dt
    if (this.lampTimer < 0) {
      this.lampTimer = 0.8
      this.placeLamps(night > 0.05)
    }
  }
  /** Real light for the nearest few lanterns after dark. The rest glow through their texture. */
  private placeLamps(on: boolean) {
    const found: (XYZ & { d: number })[] = []
    if (on) {
      const p = this.session.body,
        w = this.session.world
      for (let x = -18; x <= 18; x++)
        for (let z = -18; z <= 18; z++)
          for (let y = -4; y <= 8; y++) {
            const a = Math.floor(p.x) + x,
              b = Math.floor(p.y) + y,
              c = Math.floor(p.z) + z
            if (w.get(a, b, c) === B.lantern) found.push({ x: a, y: b, z: c, d: Math.hypot(x, y, z) })
          }
      found.sort((a, b) => a.d - b.d)
    }
    this.lamps.forEach((l, i) => {
      const f = found[i]
      l.intensity = f ? 26 : 0
      if (f) l.position.set(f.x + 0.5, f.y + 0.6, f.z + 0.5)
    })
  }
  private residents(dt: number, strategy: boolean) {
    const { state } = this.session,
      seen = new Set<number>()
    for (const p of state.people) {
      seen.add(p.id)
      let e = this.figures.get(p.id)
      if (e && e.role !== p.role) {
        e.f.dispose()
        e = undefined
      }
      if (!e) {
        e = { f: new Figure(p.id, state.meta.profile, p.role), role: p.role }
        e.f.label = new Label()
        e.f.group.add(e.f.label.sprite)
        e.f.group.position.set(p.x, p.y, p.z)
        e.f.group.rotation.y = p.yaw
        this.figures.set(p.id, e)
        this.scene.add(e.f.group)
      }
      const g = e.f.group,
        moving = this.session.isMoving(p)
      g.position.lerp(new Vector3(p.x, p.y, p.z), Math.min(1, dt * 18))
      const turn = Math.atan2(Math.sin(p.yaw - g.rotation.y), Math.cos(p.yaw - g.rotation.y))
      g.rotation.y += turn * Math.min(1, dt * 9)
      e.f.animate(dt, moving ? 0.8 : 0, /^(Plant|Harvest|Raising|Gathering|Working at)/.test(p.task))
      const label = e.f.label!,
        d = Math.hypot(p.x - this.session.body.x, p.z - this.session.body.z)
      label.sprite.visible = strategy ? this.blend > 0.6 : d < 11
      if (label.sprite.visible) {
        const k = this.plateScale(p, strategy)
        label.over(strategy)
        label.sprite.position.y = 2.15 + k * 0.32
        label.sprite.scale.set(2.6 * k, 0.65 * k, 1)
        label.set(p.name, p.task, p.citizen ? '#f3d58f' : '#a9d9c4')
      }
    }
    for (const [id, e] of this.figures)
      if (!seen.has(id)) {
        e.f.dispose()
        this.figures.delete(id)
      }
    this.signs(strategy && this.blend > 0.6)
  }
  /** Overhead plates keep one readable size on screen, however far each one is from the camera. */
  private plateScale(p: XYZ, strategy: boolean) {
    const c = this.camera.position
    return strategy ? Math.max(0.6, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) / 27) : 1
  }
  private signs(on: boolean) {
    const s = this.session,
      live = new Set<string>()
    const show = (key: string, x: number, y: number, z: number, title: string, note: string) => {
      live.add(key)
      let l = this.plates.get(key)
      if (!l) {
        this.plates.set(key, (l = new Label()))
        this.scene.add(l.sprite)
      }
      const k = this.plateScale({ x, y, z }, true)
      l.over(true)
      l.sprite.position.set(x, y + k * 0.4, z)
      l.sprite.scale.set(2.8 * k, 0.7 * k, 1)
      l.set(title, note, '#ffffff')
    }
    if (on) {
      for (const f of s.state.farms) {
        const by = s.state.people.find((p) => p.farm === f.id)
        show(
          'f' + f.id,
          f.x + 1.5,
          f.y + 2,
          f.z + 1.5,
          s.farmName(f),
          s.ripeness(f) + '% grown · ' + (by ? by.name : 'no farmer')
        )
      }
      for (const b of s.state.buildings) {
        const [w, d] = b.rot % 2 ? [...buildings[b.kind].size].reverse() : buildings[b.kind].size
        const done = b.placed >= b.total
        if (b.kind !== 'road')
          show(
            'b' + b.id,
            b.x + w / 2,
            b.y + 9,
            b.z + d / 2,
            buildings[b.kind].name,
            done ? (s.done(b) ? '' : 'Damaged') : Math.floor((b.placed / b.total) * 100) + '% built'
          )
      }
    }
    for (const [key, l] of this.plates)
      if (!live.has(key)) {
        l.dispose()
        this.plates.delete(key)
      }
  }
  private pointers(f: Frame) {
    const { hit } = f,
      show = !!hit && !f.plan && !f.strategy
    this.frameBox.visible = this.face.visible = show
    this.crack.visible = show && f.progress > 0.02
    if (hit && show) {
      this.frameBox.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5)
      this.face.position.set(
        hit.x + 0.5 + hit.nx * 0.506,
        hit.y + 0.5 + hit.ny * 0.506,
        hit.z + 0.5 + hit.nz * 0.506
      )
      this.face.lookAt(
        this.face.position.x + hit.nx,
        this.face.position.y + hit.ny,
        this.face.position.z + hit.nz + (hit.ny ? 0.0001 : 0)
      )
      this.face.visible = blocks[hit.block].kind !== 'cross'
      this.crack.position.copy(this.frameBox.position)
      this.crack.material.opacity = f.progress * 0.55
    }
    this.ghostCell.visible = !!f.cell && show
    if (f.cell && show) {
      this.ghostCell.position.set(f.cell.x + 0.5, f.cell.y + 0.5, f.cell.z + 0.5)
      this.ghostCell.material.color.set(f.cellOk ? 0xfff0c4 : 0xe2523f)
    }
    this.ghost.visible = !!f.plan && f.plan.kind !== 'farm'
    this.footprint.visible = !!f.plan
    if (f.plan && f.plan !== this.shownPlan) this.showPlan(f.plan)
    this.shownPlan = f.plan
  }
  private showPlan(p: Plan) {
    const m = new Matrix4(),
      good = new Color(0x8fe0ac),
      bad = new Color(0xf0604a),
      amber = new Color(0xf2b35e)
    let n = 0
    for (const c of p.cells) {
      if (n >= 200) break
      m.makeTranslation(c.x + 0.5, Math.max(c.y, p.kind === 'bridge' ? p.y : c.y) + 1.04, c.z + 0.5)
      this.footprint.setMatrixAt(n, m)
      this.footprint.setColorAt(n++, p.ok ? good : c.ok ? amber : bad)
    }
    this.footprint.count = n
    this.footprint.instanceMatrix.needsUpdate = true
    if (this.footprint.instanceColor) this.footprint.instanceColor.needsUpdate = true
    if (p.kind === 'farm') return
    const t = template(p.kind, this.session.state.meta.profile)
    n = 0
    for (const q of t.pieces) {
      if (n >= 1200 || (!q.y && p.kind !== 'bridge')) continue
      const [x, z] = rotated(q.x, q.z, t.w, t.d, p.rot)
      m.makeTranslation(p.x + x + 0.5, p.y + q.y + 0.5, p.z + z + 0.5)
      this.ghost.setMatrixAt(n, m)
      this.ghost.setColorAt(n++, p.ok ? good : bad)
    }
    this.ghost.count = n
    this.ghost.instanceMatrix.needsUpdate = true
    if (this.ghost.instanceColor) this.ghost.instanceColor.needsUpdate = true
  }
  private inHand(dt: number, f: Frame) {
    const want = f.held || 'none'
    if (want !== this.handItem) {
      this.handItem = want
      this.handMesh?.geometry.dispose()
      this.hand.clear()
      const block = f.held && itemBlock(f.held)
      if (block) {
        this.handMesh = new Mesh(
          this.geometry(unit(block)),
          blocks[block].kind === 'cube' || blocks[block].kind === 'pillar' ? this.solid : this.leaf
        )
        this.handMesh.scale.setScalar(0.19)
        this.handMesh.rotation.set(0.12, 0.62, 0)
      } else {
        const wood = 0x8a6540,
          metal = 0x8d9296
        const shapes: Partial<Record<Item | 'none', Parameters<typeof boxes>[0]>> = {
          none: [
            [0.09, 0.09, 0.13, 0, 0, -0.12, 0xa9764f],
            [0.085, 0.085, 0.2, 0, 0, 0.03, 0xa0704a],
            [0.115, 0.115, 0.34, 0, -0.004, 0.28, 0x35538a],
            [0.122, 0.122, 0.03, 0, -0.004, 0.12, 0xe0a845],
          ],
          hoe: [
            [0.045, 0.62, 0.045, 0, 0.1, 0, wood],
            [0.05, 0.05, 0.22, 0, 0.4, -0.1, metal],
            [0.1, 0.12, 0.03, 0, 0.36, -0.2, metal],
          ],
          axe: [
            [0.045, 0.56, 0.045, 0, 0.08, 0, wood],
            [0.05, 0.16, 0.18, 0, 0.3, -0.09, metal],
          ],
          pick: [
            [0.045, 0.56, 0.045, 0, 0.08, 0, wood],
            [0.05, 0.06, 0.44, 0, 0.36, 0, metal],
          ],
          shelterKit: [
            [0.3, 0.07, 0.07, 0, 0, 0, wood],
            [0.3, 0.07, 0.07, 0, 0.08, 0.02, 0x9d774c],
            [0.05, 0.18, 0.12, 0.05, 0.04, 0.01, 0xd8bd7c],
          ],
          rice: [
            [0.03, 0.3, 0.03, 0, 0, 0, 0xa8a454],
            [0.09, 0.12, 0.09, 0, 0.18, 0, 0xe6c869],
          ],
          millet: [
            [0.03, 0.3, 0.03, 0, 0, 0, 0xa8a454],
            [0.08, 0.18, 0.08, 0, 0.18, 0, 0xc48a4a],
          ],
          meal: [
            [0.24, 0.09, 0.24, 0, 0, 0, 0x8c5a36],
            [0.18, 0.05, 0.18, 0, 0.06, 0, 0xf0ead6],
          ],
          fibre: [
            [0.05, 0.3, 0.05, -0.05, 0, 0, 0x86a052],
            [0.05, 0.26, 0.05, 0.03, 0, 0.02, 0x9cb45e],
          ],
        }
        this.handMesh = new Mesh(boxes(shapes[want] || shapes.none!), this.handPaint)
        this.handMesh.scale.setScalar(want === 'none' ? 0.72 : 0.9)
        this.handMesh.rotation.set(
          want === 'none' ? 0.34 : -0.25,
          want === 'none' ? 0.28 : 0.3,
          want === 'none' ? 0 : 0.1
        )
      }
      this.hand.add(this.handMesh)
    }
    const b = this.session.body,
      pace = b.grounded ? Math.hypot(b.vx, b.vz) : 0
    this.swing += dt * (f.busyHands ? 13 : pace * 2.1)
    const bob = f.busyHands ? 0 : Math.min(1, pace / 4)
    this.hand.position.set(
      0.47 + Math.cos(this.swing * 0.5) * 0.012 * bob,
      -0.43 + Math.abs(Math.sin(this.swing * 0.5)) * 0.022 * bob,
      -0.72
    )
    this.hand.rotation.x +=
      ((f.busyHands ? -0.35 + Math.sin(this.swing) * 0.5 : 0) - this.hand.rotation.x) * Math.min(1, dt * 20)
  }
  private handPaint = new MeshLambertMaterial({ vertexColors: true })
  render(dt: number, f: Frame) {
    const began = performance.now()
    this.uniforms.uTime.value += dt
    this.paintBlocks()
    this.moveCamera(dt, f.strategy)
    this.light(dt)
    this.residents(dt, f.strategy)
    this.pointers(f)
    this.inHand(dt, f)
    this.renderer.render(this.scene, this.camera)
    this.frame++
    this.times.push(dt * 1000)
    if (this.times.length > 120) this.times.shift()
    this.cpu += (performance.now() - began - this.cpu) * 0.1
  }
  private cpu = 0
  get average() {
    return this.times.reduce((a, b) => a + b, 0) / (this.times.length || 1)
  }
  clearTimes() {
    this.times = []
  }
  stats(): Stats {
    const { calls, triangles } = this.renderer.info.render,
      ms = this.average,
      m = (performance as { memory?: { usedJSHeapSize: number } }).memory
    return {
      fps: Math.round(1000 / ms),
      ms: Math.round(ms * 10) / 10,
      worst: Math.round(Math.max(...this.times, 0)),
      calls,
      triangles,
      chunks: this.chunks.size,
      cpu: Math.round(this.cpu * 10) / 10,
      memory: m && Math.round(m.usedJSHeapSize / 1048576),
      ratio: this.renderer.getPixelRatio(),
    }
  }
  /** Releases every GPU resource, so repeated visits do not accumulate. */
  dispose() {
    this.session.world.onChange = undefined
    this.observer.disconnect()
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    for (const e of this.figures.values()) e.f.dispose()
    for (const l of this.plates.values()) l.dispose()
    this.player.dispose()
    this.scene.traverse((o) => {
      const m = o as Mesh
      m.geometry?.dispose()
      for (const a of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) a.dispose()
      if (o instanceof InstancedMesh) o.dispose()
    })
    this.sun.shadow.map?.dispose()
    this.uniforms.uAtlas.value?.dispose()
    this.chunks.clear()
    this.scene.clear()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
