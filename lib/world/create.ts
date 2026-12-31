import { Generator, type Meta } from './generate'
import { generatorVersion, people, pickProfile } from './places'
import type { Terrain } from './dem'
import type { WorldState } from './state'
import type { Place } from '../atlas'
/** Describes and populates a settlement on its first visit. Loaded on demand, apart from the atlas. */
export function newWorld(place: Place, seed: number, terrain: Terrain): WorldState {
  const [name, x, y, code, id] = place
  const meta: Meta = {
    place: id,
    name,
    code,
    pos: [x, y],
    seed,
    generator: generatorVersion,
    profile: pickProfile(id, code, name, terrain.elevation, terrain.relief, terrain.sea),
    terrain,
  }
  const g = new Generator(meta)
  return {
    meta,
    edits: {},
    player: { x: g.spawn.x, y: g.spawn.y, z: g.spawn.z, yaw: g.spawn.yaw, pitch: -0.12 },
    camera: { mode: 'first', strategy: false, yaw: 0.6, pitch: 0.85, dist: 46 },
    clock: 0,
    farms: [],
    buildings: [],
    people: [
      {
        id: 1,
        name: people(id, code)[0],
        role: 'farmer',
        citizen: false,
        x: g.pavilion.x + 2.5,
        y: g.pavilion.y + 1,
        z: g.pavilion.z + 6.5,
        yaw: 0,
        task: 'Looking over the empty ground by the water',
        wait: 0,
        since: 0,
      },
    ],
    store: {},
    nextId: 2,
    arrival: 3,
    hungry: 0,
    gathered: 0,
    met: false,
  }
}
