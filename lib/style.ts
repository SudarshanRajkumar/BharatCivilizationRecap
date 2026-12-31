import type { StyleSpecification, Map as GLMap, ExpressionSpecification } from 'maplibre-gl'
import { population, snapshot, type Layer } from './atlas'
import type { useAtlas } from './store'
import { base } from './base'
const tiles = (dir: string, ext: string) => [location.origin + base + '/' + dir + '/{z}/{x}/{y}.' + ext]
export function basemap(): StyleSpecification {
  const pop = [
    'match',
    ['get', 'code'],
    ...Object.entries(population).flat(),
    0,
  ] as unknown as ExpressionSpecification
  return {
    version: 8,
    sources: {
      hills: {
        type: 'raster',
        tiles: tiles('hills', 'webp'),
        tileSize: 512,
        bounds: [90.704, 22.595, 96.327, 27.058],
        minzoom: 7,
        maxzoom: 9,
      },
      relief: {
        type: 'raster',
        tiles: tiles('terrain', 'webp'),
        tileSize: 512,
        bounds: [22.5, -21.94, 135, 55.77],
        minzoom: 2,
        maxzoom: 6,
      },
      nations: { type: 'geojson', data: base + '/geo/nations.json' },
      states: { type: 'geojson', data: base + '/geo/states.json', promoteId: 'code', tolerance: 0.2 },
      india: { type: 'geojson', data: base + '/geo/india.json', tolerance: 0.18 },
      river: { type: 'geojson', data: base + '/geo/rivers.json' },
      lake: { type: 'geojson', data: base + '/geo/lakes.json' },
      old: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      network: {
        type: 'vector',
        tiles: tiles('network', 'pbf'),
        minzoom: 4,
        maxzoom: 6,
        bounds: [56, 2, 105, 39],
      },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': '#133650' } },
      { id: 'land', source: 'nations', type: 'fill', paint: { 'fill-color': '#b8aa7d' } },
      { id: 'relief', source: 'relief', type: 'raster', paint: { 'raster-fade-duration': 140 } },
      { id: 'hills', source: 'hills', type: 'raster', minzoom: 6.6, paint: { 'raster-fade-duration': 140 } },
      {
        id: 'neighbours',
        source: 'nations',
        type: 'fill',
        filter: ['!=', ['get', 'name'], 'India'],
        paint: { 'fill-color': '#091827', 'fill-opacity': 0.52 },
      },
      {
        id: 'outer',
        source: 'nations',
        type: 'line',
        paint: { 'line-color': '#dfd4b4', 'line-opacity': 0.44, 'line-width': 1, 'line-dasharray': [4, 3] },
      },
      {
        id: 'heat',
        source: 'states',
        type: 'fill',
        paint: {
          'fill-opacity': 0,
          'fill-color': [
            'interpolate',
            ['linear'],
            pop,
            0,
            '#f1dc98',
            10000,
            '#f1b150',
            40000,
            '#d77034',
            90000,
            '#aa3423',
            200000,
            '#661b30',
          ],
        },
      },
      {
        id: 'old',
        source: 'old',
        type: 'fill',
        paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.6 },
      },
      {
        id: 'old-line',
        source: 'old',
        type: 'line',
        paint: { 'line-color': '#ffedbf', 'line-width': 1.6, 'line-dasharray': [4, 2] },
      },
      { id: 'lakes', source: 'lake', type: 'fill', paint: { 'fill-color': '#479fb3' } },
      {
        id: 'water',
        source: 'river',
        type: 'line',
        paint: {
          'line-color': '#65bed7',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            ['case', ['<=', ['get', 'rank'], 4], 1, 0.3],
            6,
            ['case', ['<=', ['get', 'rank'], 4], 2, 1],
            10,
            3,
          ],
        },
      },
      ...(['roads', 'rail'] as const).map((n) => ({
        id: n,
        source: 'network',
        'source-layer': n,
        type: 'line' as const,
        layout: { visibility: 'none' as const },
        paint: {
          'line-color': n === 'roads' ? '#ffcb83' : '#4e2123',
          'line-width': 1.45,
          'line-dasharray': n === 'roads' ? [1, 0] : [4, 2],
        },
      })),
      {
        id: 'regions',
        source: 'states',
        type: 'fill',
        paint: {
          'fill-color': '#ffe883',
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            0.33,
            ['boolean', ['feature-state', 'hover'], false],
            0.16,
            0.001,
          ],
        },
      },
      {
        id: 'border-shadow',
        source: 'states',
        type: 'line',
        paint: { 'line-color': '#271b18', 'line-width': 2.2, 'line-opacity': 0.62 },
      },
      {
        id: 'borders',
        source: 'states',
        type: 'line',
        paint: { 'line-color': '#ffedb8', 'line-width': 0.85, 'line-opacity': 0.92 },
      },
      {
        id: 'coast-shadow',
        source: 'india',
        type: 'line',
        paint: { 'line-color': '#4e300d', 'line-width': 5, 'line-blur': 2 },
      },
      { id: 'coast', source: 'india', type: 'line', paint: { 'line-color': '#ffda86', 'line-width': 2.1 } },
      {
        id: 'selection',
        source: 'states',
        type: 'line',
        paint: {
          'line-color': '#fff1a2',
          'line-width': 3,
          'line-opacity': ['case', ['boolean', ['feature-state', 'selected'], false], 1, 0],
        },
      },
    ],
  }
}
export function addGrid(map: GLMap) {
  const c = document.createElement('canvas')
  c.width = 100
  c.height = 58
  const g = c.getContext('2d')!
  g.strokeStyle = 'rgba(42,29,17,0.55)'
  g.lineWidth = 1.65
  g.beginPath()
  g.moveTo(0, 29)
  g.lineTo(17, 29)
  g.lineTo(33, 0)
  g.moveTo(17, 29)
  g.lineTo(33, 58)
  g.moveTo(33, 0)
  g.lineTo(67, 0)
  g.lineTo(83, 29)
  g.lineTo(100, 29)
  g.moveTo(83, 29)
  g.lineTo(67, 58)
  g.lineTo(33, 58)
  g.stroke()
  map.addImage('hex', g.getImageData(0, 0, 100, 58), { pixelRatio: 2 })
  map.addLayer(
    { id: 'hex', source: 'india', type: 'fill', paint: { 'fill-pattern': 'hex', 'fill-opacity': 0.4 } },
    'water'
  )
}
export const atlasColors = [
  '#a44f38',
  '#d0a144',
  '#558e92',
  '#7167a0',
  '#408558',
  '#aa6a8b',
  '#89683b',
  '#327baa',
]
export function atlasColor(name: string) {
  return atlasColors[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % atlasColors.length, 0)]
}
type Atlas = ReturnType<typeof useAtlas.getState>
export function styler(map: GLMap, error: (msg: string) => void) {
  let prev: Atlas | undefined,
    old: number | null = null,
    highlight = ''
  return (s: Atlas) => {
    const l = s.layers,
      selected = s.selected
    const id =
      selected?.type === 'state' ? selected.region.code : selected?.type === 'city' ? selected.place[3] : ''
    if (highlight !== id) {
      if (highlight) map.setFeatureState({ source: 'states', id: highlight }, { selected: false })
      if (id) map.setFeatureState({ source: 'states', id }, { selected: true })
      highlight = id
    }
    const y = l.history && !s.game ? snapshot(s.year) : null
    if (old !== y) {
      old = y
      const source = map.getSource<import('maplibre-gl').GeoJSONSource>('old')!
      source.setData({ type: 'FeatureCollection', features: [] })
      if (y)
        fetch(base + '/history/' + y + '.json')
          .then((r) => r.json())
          .then((data) => {
            if (old !== y || !map.getSource('old')) return
            for (const f of data.features) f.properties.color = atlasColor(f.properties.group)
            source.setData(data)
          })
          .catch(() => error('Historical regions could not load.'))
    }
    if (l === prev?.layers && s.light === prev.light && s.year === prev.year && s.game === prev.game) return
    const alpha = (key: Layer) => l[key] / 100
    const opacity = (id: string, value: number, kind = 'line') =>
      map.setPaintProperty(id, kind + '-opacity', value)
    opacity('hills', alpha('terrain'), 'raster')
    opacity('relief', alpha('terrain'), 'raster')
    map.setPaintProperty('relief', 'raster-brightness-min', s.light ? 0.13 : 0)
    opacity('neighbours', l.borders ? (s.light ? 0.29 : 0.52) : 0.13, 'fill')
    opacity('hex', alpha('hex'), 'fill')
    opacity('heat', alpha('people') * 0.82, 'fill')
    opacity('old', y ? alpha('history') * 0.85 : 0, 'fill')
    opacity('old-line', y ? Math.min(alpha('history') * 1.3, 1) : 0)
    opacity('lakes', alpha('water'), 'fill')
    opacity('water', alpha('water') * 0.84)
    for (const name of ['roads', 'rail'] as const) {
      map.setLayoutProperty(name, 'visibility', l[name] ? 'visible' : 'none')
      opacity(name, alpha(name))
    }
    for (const name of ['outer', 'border-shadow', 'borders', 'coast-shadow', 'coast'])
      opacity(
        name,
        alpha('borders') *
          (name === 'outer' ? 0.48 : name === 'border-shadow' ? 0.68 : name === 'borders' ? 0.83 : 1)
      )
    for (const name of ['regions', 'selection'])
      map.setLayoutProperty(name, 'visibility', l.borders ? 'visible' : 'none')
    prev = s
  }
}
