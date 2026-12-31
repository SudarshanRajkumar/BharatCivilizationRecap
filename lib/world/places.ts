import { hash } from './noise'
import { byCode, type Place, type Pos } from '../atlas'
import { coastal, type Town } from '../simulation'
// Landscape profiles. A profile is a stylized regional type, not a survey of the settlement.
export type Profile = 'valley' | 'ridge' | 'plain' | 'plateau' | 'desert' | 'coast' | 'mountain'
export type Shape = {
  label: string
  terraceW: number
  maxLevel: number
  hillFrom: number
  hillAmp: number
  hillRough: number
  trees: ('round' | 'bamboo' | 'pine' | 'palm' | 'thorn')[]
  density: number
  paddies: boolean
  ground: 'grass' | 'dry' | 'sand' | 'laterite'
  crop: 'rice' | 'millet'
  grass: [number, number, number]
  leaf: [number, number, number]
  haze: [number, number, number]
}
export const shapes: Record<Profile, Shape> = {
  valley: {
    label: 'river valley',
    terraceW: 12,
    maxLevel: 3,
    hillFrom: 62,
    hillAmp: 27,
    hillRough: 1,
    trees: ['round', 'bamboo', 'round', 'pine'],
    density: 0.5,
    paddies: true,
    ground: 'grass',
    crop: 'rice',
    grass: [0.74, 0.88, 0.5],
    leaf: [0.56, 0.78, 0.44],
    haze: [0.72, 0.84, 0.87],
  },
  ridge: {
    label: 'terraced ridge',
    terraceW: 5,
    maxLevel: 13,
    hillFrom: 58,
    hillAmp: 21,
    hillRough: 1.25,
    trees: ['pine', 'round', 'pine', 'bamboo'],
    density: 0.62,
    paddies: true,
    ground: 'grass',
    crop: 'rice',
    grass: [0.66, 0.8, 0.48],
    leaf: [0.46, 0.68, 0.44],
    haze: [0.75, 0.82, 0.88],
  },
  plain: {
    label: 'river plain',
    terraceW: 22,
    maxLevel: 1,
    hillFrom: 90,
    hillAmp: 4,
    hillRough: 0.7,
    trees: ['round', 'round', 'bamboo'],
    density: 0.18,
    paddies: true,
    ground: 'grass',
    crop: 'rice',
    grass: [0.82, 0.88, 0.5],
    leaf: [0.58, 0.74, 0.4],
    haze: [0.8, 0.82, 0.78],
  },
  plateau: {
    label: 'plateau',
    terraceW: 16,
    maxLevel: 2,
    hillFrom: 56,
    hillAmp: 14,
    hillRough: 1.1,
    trees: ['thorn', 'round', 'thorn'],
    density: 0.24,
    paddies: false,
    ground: 'laterite',
    crop: 'millet',
    grass: [0.8, 0.8, 0.42],
    leaf: [0.58, 0.72, 0.36],
    haze: [0.83, 0.79, 0.72],
  },
  desert: {
    label: 'dry country',
    terraceW: 14,
    maxLevel: 0,
    hillFrom: 34,
    hillAmp: 8,
    hillRough: 1.4,
    trees: ['thorn'],
    density: 0.07,
    paddies: false,
    ground: 'sand',
    crop: 'millet',
    grass: [0.86, 0.82, 0.46],
    leaf: [0.64, 0.7, 0.4],
    haze: [0.87, 0.81, 0.7],
  },
  coast: {
    label: 'coast',
    terraceW: 18,
    maxLevel: 1,
    hillFrom: 60,
    hillAmp: 11,
    hillRough: 0.9,
    trees: ['palm', 'palm', 'round'],
    density: 0.26,
    paddies: true,
    ground: 'grass',
    crop: 'rice',
    grass: [0.7, 0.88, 0.48],
    leaf: [0.52, 0.78, 0.42],
    haze: [0.72, 0.84, 0.88],
  },
  mountain: {
    label: 'mountain valley',
    terraceW: 7,
    maxLevel: 6,
    hillFrom: 42,
    hillAmp: 32,
    hillRough: 1.2,
    trees: ['pine', 'pine', 'round'],
    density: 0.5,
    paddies: false,
    ground: 'grass',
    crop: 'millet',
    grass: [0.62, 0.78, 0.48],
    leaf: [0.4, 0.62, 0.42],
    haze: [0.75, 0.82, 0.89],
  },
}
/** Hand-tuned scenes. Every other settlement uses a generated regional landscape. */
export const featured: Record<number, { title: string; profile: Profile; people: string[]; water: string }> =
  {
    1269771: {
      title: 'Imphal Valley',
      profile: 'valley',
      people: [
        'Tomba',
        'Thoibi',
        'Chaoba',
        'Ibemhal',
        'Sanatomba',
        'Memcha',
        'Ibohal',
        'Leima',
        'Tombi',
        'Mani',
        'Bembem',
        'Nilamani',
      ],
      water: 'the channel',
    },
    1266366: {
      title: 'Kohima Ridge',
      profile: 'ridge',
      people: [
        'Vizol',
        'Neikuo',
        'Kevi',
        'Medo',
        'Zhavi',
        'Asenuo',
        'Ruokuo',
        'Vikho',
        'Khrie',
        'Dziesevi',
        'Mhiesi',
        'Visie',
      ],
      water: 'the hill stream',
    },
  }
const pools: Record<string, string[]> = {
  east: [
    'Bimal',
    'Rina',
    'Anup',
    'Mala',
    'Dipen',
    'Junu',
    'Hiren',
    'Lakhi',
    'Rupam',
    'Bina',
    'Arun',
    'Mitali',
  ],
  south: [
    'Kannan',
    'Meena',
    'Ravi',
    'Lakshmi',
    'Murugan',
    'Kaveri',
    'Suresh',
    'Devi',
    'Anand',
    'Selvi',
    'Gopal',
    'Radha',
  ],
  west: [
    'Bhima',
    'Kamala',
    'Raju',
    'Jaya',
    'Mohan',
    'Tara',
    'Hari',
    'Sona',
    'Ganesh',
    'Rekha',
    'Vijay',
    'Asha',
  ],
  north: [
    'Kishan',
    'Sita',
    'Ramu',
    'Gita',
    'Balwant',
    'Noor',
    'Iqbal',
    'Meera',
    'Gurdev',
    'Phool',
    'Salim',
    'Uma',
  ],
}
const south = ['TN', 'KL', 'KA', 'AP', 'TG', 'PY', 'LD', 'AN'],
  west = ['MH', 'GJ', 'GA', 'DH', 'RJ', 'MP', 'CT'],
  east = ['WB', 'OR', 'AS', 'AR', 'ML', 'MN', 'MZ', 'NL', 'TR', 'SK', 'JH', 'BR']
export type Support = 'reconstruction' | 'generated'
export const support = (id?: number): Support => (id && featured[id] ? 'reconstruction' : 'generated')
export const people = (id: number, code: string) =>
  featured[id]?.people ||
  pools[
    south.includes(code) ? 'south' : west.includes(code) ? 'west' : east.includes(code) ? 'east' : 'north'
  ]
export function sceneTitle(id: number, name: string) {
  const f = featured[id]
  return f ? f.title + ' · Fictional reconstruction' : name + ' · Generated landscape'
}
/** Picks a regional type once, when a world is first created. The result is stored with the world. */
export function pickProfile(
  id: number,
  code: string,
  name: string,
  elevation: number,
  relief: number,
  sea: number
): Profile {
  if (featured[id]) return featured[id].profile
  if (sea > 0.3 || coastal.includes(name) || code === 'LD' || code === 'AN') return 'coast'
  if (code === 'LA' || (['HP', 'UT', 'SK', 'JK', 'AR'].includes(code) && relief > 500)) return 'mountain'
  if (relief > 650) return 'ridge'
  if (code === 'RJ' || (code === 'GJ' && relief < 160)) return 'desert'
  if (['MZ', 'NL', 'ML', 'MN'].includes(code)) return relief > 350 ? 'ridge' : 'valley'
  if (['KA', 'TG', 'MH', 'MP', 'CT', 'JH', 'AP', 'TN'].includes(code) && elevation > 180) return 'plateau'
  return relief > 380 ? 'valley' : 'plain'
}
export const regionName = (code: string) => byCode[code]?.name || code
export const near = (a: Pos, b: Pos) => Math.hypot(a[0] - b[0], a[1] - b[1])
/**
 * Finds the settlement record for a town. Towns saved before place IDs existed match only when the
 * name and coordinates point to exactly one record.
 */
export function resolvePlace(places: Place[], t: Town): Place | undefined {
  if (t.id) return places.find((p) => p[4] === t.id)
  const hits = places.filter((p) => p[0] === t.name && near([p[1], p[2]], t.pos) < 0.02)
  return hits.length === 1 ? hits[0] : undefined
}
export const generatorVersion = 1
export const worldSeed = (campaign: number, place: number, version = generatorVersion) =>
  hash(campaign | 0, place, version, Math.floor(campaign / 4294967296))
