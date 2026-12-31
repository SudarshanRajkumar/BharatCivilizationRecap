import type { Item } from './rules'
// The block catalogue. IDs are written into saves: append only, never renumber.
export const B = {
  air: 0,
  grass: 1,
  soil: 2,
  stone: 3,
  path: 4,
  clay: 5,
  sand: 6,
  water: 7,
  log: 8,
  leaves: 9,
  bamboo: 10,
  bambooLeaf: 11,
  plank: 12,
  thatch: 13,
  mud: 14,
  paddy: 15,
  rice: 16,
  tilled: 17,
  crop1: 18,
  crop2: 19,
  crop3: 20,
  tallgrass: 21,
  reed: 22,
  flower: 23,
  cobble: 24,
  brick: 25,
  lantern: 26,
  paving: 27,
  post: 28,
  pine: 29,
  needles: 30,
  frond: 31,
  laterite: 32,
  cloth: 33,
  plaster: 34,
  rail: 35,
  panel: 36,
  drygrass: 37,
  offcut: 38,
  snow: 39,
  acacia: 40,
  weave: 41,
} as const
export type Block = number
// Layer names of the generated texture array. Order only affects rendering, never saves.
export const textures = [
  'grassTop',
  'grassSide',
  'soil',
  'stone',
  'path',
  'clay',
  'sand',
  'log',
  'logTop',
  'leaves',
  'bamboo',
  'bambooTop',
  'bambooLeaf',
  'plank',
  'thatch',
  'mud',
  'riceTall',
  'tilled',
  'crop1',
  'crop2',
  'crop3',
  'tallgrass',
  'reed',
  'flower',
  'cobble',
  'brick',
  'lantern',
  'paving',
  'post',
  'pine',
  'needles',
  'frond',
  'laterite',
  'cloth',
  'plaster',
  'rail',
  'panel',
  'drygrass',
  'drygrassSide',
  'offcut',
  'snow',
  'acacia',
  'weave',
] as const
export type Texture = (typeof textures)[number]
/** `pillar` is a narrow box that still fills its cell for collisions. */
export type Kind = 'cube' | 'pillar' | 'cutout' | 'cross' | 'liquid' | 'sheet'
export type BlockInfo = {
  name: string
  kind: Kind
  solid: boolean
  /** top, side, bottom */
  tex: [Texture, Texture, Texture]
  drop?: Item
  /** Seconds to gather by hand. Infinity cannot be gathered. */
  hard: number
  tool?: 'axe' | 'pick' | 'hoe'
  sway?: number
  /** Side margin of a pillar, in blocks. */
  inset?: number
}
const cube = (
  name: string,
  tex: Texture | [Texture, Texture, Texture],
  drop: Item | undefined,
  hard: number,
  tool?: BlockInfo['tool'],
  extra: Partial<BlockInfo> = {}
): BlockInfo => ({
  name,
  kind: 'cube',
  solid: true,
  tex: typeof tex === 'string' ? [tex, tex, tex] : tex,
  drop,
  hard,
  tool,
  ...extra,
})
const plant = (
  name: string,
  tex: Texture,
  drop: Item | undefined,
  extra: Partial<BlockInfo> = {}
): BlockInfo => ({
  name,
  kind: 'cross',
  solid: false,
  tex: [tex, tex, tex],
  drop,
  hard: 0.15,
  sway: 0.7,
  ...extra,
})
export const blocks: BlockInfo[] = []
const set = (id: number, info: BlockInfo) => (blocks[id] = info)
set(B.air, { name: 'Air', kind: 'cross', solid: false, tex: ['soil', 'soil', 'soil'], hard: Infinity })
set(B.grass, cube('Grassy soil', ['grassTop', 'grassSide', 'soil'], 'soil', 0.55))
set(B.soil, cube('Soil', 'soil', 'soil', 0.5))
set(B.stone, cube('Exposed stone', 'stone', 'stone', 1.5, 'pick'))
set(B.path, cube('Earthen path', ['path', 'soil', 'soil'], 'soil', 0.5))
set(B.clay, cube('Clay', 'clay', 'clay', 0.6))
set(B.sand, cube('Sand', 'sand', 'sand', 0.4))
set(B.water, { name: 'Water', kind: 'liquid', solid: false, tex: ['mud', 'mud', 'mud'], hard: Infinity })
set(B.log, cube('Timber log', ['logTop', 'log', 'logTop'], 'wood', 1.1, 'axe'))
set(B.leaves, cube('Leaves', 'leaves', 'fibre', 0.2, undefined, { kind: 'cutout', sway: 0.25 }))
set(
  B.bamboo,
  cube('Bamboo', ['bambooTop', 'bamboo', 'bambooTop'], 'bamboo', 0.6, 'axe', { kind: 'pillar', inset: 0.31 })
)
set(
  B.bambooLeaf,
  cube('Bamboo leaves', 'bambooLeaf', 'fibre', 0.2, undefined, { kind: 'cutout', sway: 0.45 })
)
set(B.plank, cube('Timber boards', 'plank', 'plank', 0.8, 'axe'))
set(B.thatch, cube('Thatch', 'thatch', 'thatch', 0.5))
set(B.mud, cube('Paddy mud', 'mud', 'clay', 0.5))
set(B.paddy, {
  name: 'Standing water',
  kind: 'sheet',
  solid: false,
  tex: ['mud', 'mud', 'mud'],
  hard: Infinity,
})
set(B.rice, plant('Paddy rice', 'riceTall', 'fibre'))
set(B.tilled, cube('Tilled soil', ['tilled', 'soil', 'soil'], 'soil', 0.5))
set(B.crop1, plant('Seedlings', 'crop1', undefined))
set(B.crop2, plant('Growing crop', 'crop2', undefined))
set(B.crop3, plant('Ripe crop', 'crop3', 'rice'))
set(B.tallgrass, plant('Tall grass', 'tallgrass', 'fibre'))
set(B.reed, plant('Reeds', 'reed', 'fibre'))
set(B.flower, plant('Wild flowers', 'flower', 'fibre'))
set(B.cobble, cube('Stone wall', 'cobble', 'stone', 1.3, 'pick'))
set(B.brick, cube('Brickwork', 'brick', 'brick', 1.3, 'pick'))
set(B.lantern, cube('Lantern', 'lantern', 'lantern', 0.3, undefined, { kind: 'pillar', inset: 0.22 }))
set(B.paving, cube('Stone paving', ['paving', 'cobble', 'cobble'], 'stone', 1.1, 'pick'))
set(B.post, cube('Timber frame', ['logTop', 'post', 'logTop'], 'wood', 1, 'axe'))
set(B.pine, cube('Pine log', ['logTop', 'pine', 'logTop'], 'wood', 1.1, 'axe'))
set(B.needles, cube('Pine needles', 'needles', 'fibre', 0.2, undefined, { kind: 'cutout', sway: 0.2 }))
set(B.frond, cube('Palm frond', 'frond', 'fibre', 0.2, undefined, { kind: 'cutout', sway: 0.5 }))
set(B.laterite, cube('Laterite', 'laterite', 'clay', 0.7))
set(B.cloth, cube('Woven awning', 'cloth', 'fibre', 0.3))
set(B.plaster, cube('Lime plaster', 'plaster', 'clay', 0.9))
set(B.rail, cube('Rail bed', ['rail', 'cobble', 'cobble'], 'stone', 1.4, 'pick'))
set(B.panel, cube('Solar panel', ['panel', 'post', 'post'], 'offcut', 1))
set(B.drygrass, cube('Dry grassland', ['drygrass', 'drygrassSide', 'soil'], 'soil', 0.5))
set(B.offcut, cube('Stacked scraps', 'offcut', 'offcut', 0.4))
set(B.snow, cube('Snow', 'snow', 'soil', 0.4))
set(B.acacia, cube('Thorn tree leaves', 'acacia', 'fibre', 0.2, undefined, { kind: 'cutout', sway: 0.2 }))
set(B.weave, cube('Woven bamboo wall', 'weave', 'bamboo', 0.6, 'axe'))
export const isSolid = (b: Block) => blocks[b].solid
export const isWater = (b: Block) => b === B.water
/** Hides the neighbouring face completely. */
export const isOpaque = (b: Block) => blocks[b].kind === 'cube'
export const isCrop = (b: Block) => b === B.crop1 || b === B.crop2 || b === B.crop3
/** Plants and standing water give way when something is built over them. */
export const isReplaceable = (b: Block) => b === B.air || (!blocks[b].solid && !isCrop(b))
