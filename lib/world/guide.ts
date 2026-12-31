import { count } from './bag'
import { buildings, type Role } from './rules'
import { featured, regionName } from './places'
import { rank } from '../civilization'
import type { Game } from '../simulation'
import type { Session } from './session'
import type { Person } from './state'
export const waterName = (s: Session) => featured[s.state.meta.place]?.water || 'the channel'
type Step = { text: string; done: boolean; detail?: string }
/** The starter journey, read from real state. No step can be ticked without doing the thing it names. */
export function journey(s: Session, game: Game | undefined, saved: boolean, touch = false): Step[] {
  // The same steps name buttons on a touch screen and keys everywhere else.
  const how = (keys: string, buttons: string) => (touch ? buttons : keys)
  const { state, kit } = s,
    n = (k: 'wood' | 'stone') => count(kit.slots, k)
  const shelter = state.buildings.some((b) => b.kind === 'shelter' && b.placed >= b.total),
    kitMade = shelter || count(kit.slots, 'shelterKit') > 0,
    farm = state.farms.length > 0,
    hoe = farm || count(kit.slots, 'hoe') > 0,
    settled = s.citizens.length > 0
  const farmer = state.people.find((p) => !p.citizen)?.name || state.people[0]?.name || 'the farmer'
  const wood = (kitMade ? 0 : 4) + (hoe ? 0 : 2),
    stone = hoe ? 0 : 1
  const gathered = (kitMade && hoe) || (n('wood') >= wood && n('stone') >= stone)
  const steps: Step[] = [
    {
      text: 'Walk down to ' + waterName(s),
      done: state.met || state.gathered > 0 || s.toWater < 8,
      detail: how('WASD to walk, mouse to look', 'Use the stick to walk, drag to look'),
    },
    {
      text: 'Gather timber and stone',
      done: gathered,
      detail:
        how('Hold left click', 'Hold Gather') +
        ' on a tree or a rock · timber ' +
        Math.min(n('wood'), wood) +
        '/' +
        wood +
        ', stone ' +
        Math.min(n('stone'), stone) +
        '/' +
        stone,
    },
    { text: 'Craft a shelter kit', done: kitMade, detail: how('Press I', 'Open the bag') + ' · 4 timber' },
    {
      text: 'Raise your first shelter',
      done: shelter,
      detail: how(
        'Press B, pick First shelter, then click dry level ground',
        'Open blueprints, pick First shelter, then confirm on dry level ground'
      ),
    },
    {
      text: 'Invite ' + farmer + ' to settle',
      done: settled,
      detail: how('Walk up and press E', 'Walk up and tap Use'),
    },
    { text: 'Craft a hoe', done: hoe, detail: how('Press I', 'Open the bag') + ' · 2 timber and 1 stone' },
    {
      text: 'Till a farm beside the water',
      done: farm,
      detail: how(
        'Press B, pick Farm plot, then aim near the bank',
        'Open blueprints, pick Farm plot, then look at the bank'
      ),
    },
    {
      text: 'Send a farmer to work the plot',
      done: state.people.some((p) => p.farm),
      detail: how('Press E on the farmer or the plot', 'Tap Use on the farmer or the plot'),
    },
    {
      text: 'Rise above the settlement',
      done: !!game && game.turn > 0,
      detail: how('Press C, then choose Next year', 'Open the overhead view, then choose Next year'),
    },
    {
      text: 'Save your settlement',
      done: saved,
      detail: how('Press M, then Save and return', 'Open the map button, then Save and return'),
    },
  ]
  return steps
}
/** The next thing worth doing, first from the journey and then from growth. */
export function nextGoal(
  s: Session,
  game: Game | undefined,
  saved: boolean,
  touch = false
): { text: string; detail?: string; index: number; total: number } {
  const steps = journey(s, game, saved, touch),
    i = steps.findIndex((a) => !a.done)
  if (i >= 0) return { ...steps[i], index: i + 1, total: steps.length }
  const { state } = s,
    has = (k: keyof typeof buildings) => state.buildings.some((b) => b.kind === k && s.done(b))
  const site = state.buildings.find((b) => b.placed < b.total)
  const at = { index: 0, total: 0 }
  if (site)
    return {
      text: 'Finish the ' + buildings[site.kind].name.toLowerCase(),
      detail: (touch ? 'Tap Use' : 'Press E') + ' beside it, or employ a builder',
      ...at,
    }
  if (!state.farms.some((f) => f.cycles > 0))
    return {
      text: 'Bring in the first harvest',
      detail: 'Rice ripens in under a minute of daylight work',
      ...at,
    }
  if (state.people.some((p) => !p.citizen))
    return {
      text: 'Welcome the newcomer',
      detail: s.housing > s.citizens.length ? 'Find them near the shelter' : 'Build a home to make room',
      ...at,
    }
  if (s.citizens.length >= s.housing)
    return { text: 'Raise a family home', detail: 'More beds and stored grain bring newcomers', ...at }
  if (!has('store'))
    return {
      text: 'Build a granary',
      detail: 'The village store holds ' + s.stored + ' of ' + s.capacity,
      ...at,
    }
  if (!has('well')) return { text: 'Dig a village well', detail: 'Confirms the Store water project', ...at }
  if (!has('market'))
    return { text: 'Open a market stall', detail: 'A merchant can then trade your surplus', ...at }
  if (!has('school')) return { text: 'Open a school', detail: 'Confirms the Teach literacy project', ...at }
  const r = game && rank(game)
  if (r?.next) return { text: 'Become a ' + r.next.name.toLowerCase(), detail: r.next.need, ...at }
  return { text: 'Shape the settlement as you like', detail: 'Everything here can be built by hand', ...at }
}
export type Line = { ask: string; answer: string }
const work: Partial<Record<Role, string>> = {
  builder: 'Mark out a site and I will raise it one course at a time. Your own hands make it faster.',
  gatherer: 'There is timber on the slope. Whatever I cut goes to the village store.',
  merchant: 'A stall under an awning is enough. I trade goods for goods, never from the treasury.',
  teacher: 'Give me a room with light and I will fill it with children and arguments.',
  healer: 'Clean water, dry floors, a bed of herbs. Most of healing is housekeeping.',
  guard: 'I walk the edge and count who comes and goes. Quiet days are good days.',
  farmer: 'Rice wants wet feet and patience. Show me level soil by the water.',
}
/** Short local dialogue. It explains the real rules and reacts to real annual results. */
export function talk(s: Session, p: Person, game: Game | undefined): { greeting: string; lines: Line[] } {
  const water = waterName(s),
    first = p.id === 1,
    home = s.state.meta.name
  const mood =
    s.state.hungry > 0
      ? 'The grain ran out. We work, but slowly.'
      : game && game.food < 35
        ? 'Word from the other villages is thin harvests. Another farm would ease people.'
        : s.season === 'dry'
          ? 'A dry year. The seedlings stand still and look at the sky.'
          : s.season === 'wet'
            ? 'Good rain this year. You can almost hear the fields growing.'
            : 'The season is steady. A good time to build.'
  const greeting = !p.citizen
    ? first
      ? s.state.met
        ? 'Back again. The ground by the bank is still empty.'
        : 'You came by the old path. I am ' +
          p.name +
          '. I have been watching that empty ground by the water, and it wants a farm.'
      : 'I am ' + p.name + ', a ' + p.role + '. I heard there was grain and a roof here.'
    : mood
  const lines: Line[] = []
  if (first)
    lines.push({
      ask: 'Where is the water?',
      answer:
        'Follow the earthen path straight down the slope and you will reach ' +
        water +
        '. It runs all year. A plot has to sit on level soil within five steps of its edge, so look at the strip between the water and the bank path.',
    })
  if (!s.state.buildings.length)
    lines.push({
      ask: 'I have nothing. Where do I begin?',
      answer:
        'With your hands. Pull timber from the trees by the path and break loose stone from the outcrop. Four timber make a shelter kit. Two timber and one stone make a hoe. Sleep dry first, then farm.',
    })
  lines.push({ ask: 'What do you do best?', answer: work[p.role]! })
  if (p.citizen) {
    if (game)
      lines.push({
        ask: 'How is the realm?',
        answer:
          game.stability < 40
            ? 'Uneasy. People talk about taxes more than the weather.'
            : game.learning >= 60
              ? 'Children read the notices to their grandparents now. I like that.'
              : game.trade >= 45
                ? 'Busy roads. I met a trader who had walked for nine days.'
                : game.health >= 65
                  ? 'Fewer fevers this year. The care houses are earning their keep.'
                  : 'Quiet. There is room for almost everything we do not have yet.',
      })
    lines.push({
      ask: 'What should come next?',
      answer: nextGoal(s, game, true).text + '. ' + (nextGoal(s, game, true).detail || '') + '.',
    })
  } else
    lines.push({
      ask: 'What is this place?',
      answer:
        home +
        ', in ' +
        regionName(s.state.meta.code) +
        '. At least, one way it might have been. Nobody here will find us in a history book.',
    })
  return { greeting, lines }
}
