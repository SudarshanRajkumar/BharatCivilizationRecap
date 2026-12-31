// Modern thematic points name regions in the cited reports. These are
// representative anchors, not surveyed deposits, land parcels or shipping tracks.
import type { Pos } from '../lib/atlas'
export type Theme = 'agriculture' | 'ecology' | 'trade' | 'resources'
export type ThemePoint = { name: string; pos: Pos; summary: string; source: string; layer: Theme }
const ag = 'https://www.apeda.gov.in/apedawebsite/Announcements/AGRI_EXPORT_POLICY.pdf#page=18'
const ports = 'https://www.shipmin.gov.in/sites/default/files/Annual%20Report%202022-23%20English.pdf#page=27'
const mineral =
  'https://ibm.gov.in/writereaddata/files/177426215469c1178a48453IMYB_2024_EBookFinal.pdf#page=217'
const crops: [string, number, number, string][] = [
  ['Mango', 73.3, 17, 'Ratnagiri and Sindhudurg, Maharashtra'],
  ['Mango', 70.46, 21.5, 'Junagadh, Gujarat'],
  ['Grapes', 73.79, 20, 'Nashik, Maharashtra'],
  ['Rose onion', 77.73, 13.43, 'Chikkaballapura, Karnataka'],
  ['Potato', 78.01, 27.17, 'Agra, Uttar Pradesh'],
  ['Tea', 94.91, 27.48, 'Dibrugarh, Assam'],
  ['Isabgol', 73.03, 26.29, 'Jodhpur, Rajasthan'],
]
const hubs: [string, number, number][] = [
  ['Mumbai', 72.85, 18.95],
  ['Chennai', 80.29, 13.09],
  ['Kolkata', 88.31, 22.53],
  ['Cochin', 76.26, 9.96],
  ['Paradip', 86.69, 20.27],
  ['Visakhapatnam', 83.28, 17.68],
  ['Mormugao', 73.8, 15.41],
  ['New Mangalore', 74.81, 12.93],
  ['Deendayal (Kandla)', 70.22, 23.02],
  ['V.O. Chidambaranar', 78.21, 8.75],
  ['Jawaharlal Nehru', 72.96, 18.95],
  ['Kamarajar', 80.33, 13.26],
]
const habitats: [string, number, number, string, number][] = [
  [
    'Western Ghats',
    77.07,
    10.18,
    'The mountain forests intercept monsoon air along the west coast. Their varied elevations support many species found only in this range.',
    1342,
  ],
  [
    'Sundarbans',
    88.9,
    21.94,
    'A tidal delta where salt-tolerant mangroves grow along channels and mudflats shared across the India–Bangladesh border.',
    452,
  ],
  [
    'Kaziranga',
    93.35,
    26.59,
    'Seasonal flooding of the Brahmaputra shapes this mosaic of grassland, wetlands and forest in Assam.',
    337,
  ],
  [
    'Manas',
    91,
    26.73,
    'A transition between Himalayan foothills and river plains links forests and grasslands along the Bhutan frontier.',
    338,
  ],
  [
    'Keoladeo',
    77.52,
    27.16,
    'Water management sustains a seasonal wetland and habitat for migratory birds in a relatively dry part of Rajasthan.',
    340,
  ],
  [
    'Nanda Devi',
    79.97,
    30.38,
    'Strong elevation gradients across the high Himalayas create habitats from forest and alpine meadow to glacial terrain.',
    335,
  ],
]
export const themes: ThemePoint[] = [
  ...crops.map(([crop, x, y, place]): ThemePoint => ({
    name: crop + ' · ' + place.split(',')[0],
    pos: [x, y],
    layer: 'agriculture',
    summary:
      place +
      ' appears in the Agriculture Export Policy as a cluster for ' +
      crop.toLowerCase() +
      '. The marker represents one district in the policy list. It does not measure current yield.',
    source: ag,
  })),
  ...hubs.map(([n, x, y]): ThemePoint => ({
    name: n + ' port',
    pos: [x, y],
    layer: 'trade',
    summary:
      'A maritime trade gateway listed among the twelve government-owned major ports in the Ministry’s 2022–23 report. The pin is a locator only. No cargo volume or historical trade route is implied.',
    source: ports,
  })),
  ...habitats.map(([name, x, y, summary, id]): ThemePoint => ({
    name,
    pos: [x, y],
    layer: 'ecology',
    summary,
    source: 'https://whc.unesco.org/en/list/' + id + '/',
  })),
  {
    name: 'Keonjhar iron ore',
    pos: [85.6, 21.63],
    layer: 'resources',
    summary:
      'The Indian Minerals Yearbook records haematite and magnetite in Kendujhar district, Odisha. This pin represents the district.',
    source: mineral,
  },
  {
    name: 'Talcher coalfield',
    pos: [85.22, 20.95],
    layer: 'resources',
    summary:
      'Coal occurs in the Talcher coalfield of Odisha. This regional anchor is neither a mine location nor an estimate of reserves.',
    source: mineral,
  },
  {
    name: 'Koraput graphite',
    pos: [82.71, 18.81],
    layer: 'resources',
    summary:
      'Graphite occurrences are recorded in the Koraput district of Odisha. Only selected districts are shown.',
    source: mineral,
  },
]
