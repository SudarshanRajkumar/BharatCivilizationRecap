# BharatCiv — The Living Civilization of India

BharatCiv is an interactive regional atlas and a separate, seeded civilization sandbox. In the sandbox you can also walk into your towns: a playable 3D voxel world where you start with empty hands and build a settlement. This edition prioritizes present-day India, the eight northeastern states and a curated historical record. It runs from static files after the Next.js build. Geography, terrain, fonts, historical data and the worker are bundled locally.

Game concept and planning assistance by **ChatGPT**.

## Run on your Mac

Use Node.js 22.12 or later in the 22 series, or Node.js 24. Development and build checks used Node.js 24. Unzip the project, open Terminal in the directory containing package.json and run the following commands.

```sh
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). No keys, database, .env file, account or tile server are required. Keep the browser tab open while developing. Use Control-C to stop the server.

For a repeatable installation from the lockfile and an optimized local build, use the commands below.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm start
```

The production build goes in `out/`. Serve it at the root of an HTTP origin. Opening the HTML via the file protocol will break data and worker loading. The optional `NEXT_TELEMETRY_DISABLED=1` environment variable opts out of Next telemetry. No application environment variables are required.

## Try the atlas

1. Use / or Command-K to find **Imphal**, click the city, then open **Kangla Fort** or **Battle of Imphal**. The latter zooms to a schematic connection through Kohima. Esc returns to the overview.
2. Open **Explore regions** for the states, union territories and camera shortcuts to the Northeast and both island groups. Tap a state or use the search results to see its reference population and settlements.
3. Tap the year at bottom left to enter an exact date or choose a reconstruction. Try **300 BCE** and **1700 CE**. The split-panel icon stores a date. Pick a second date and switch between them on the same map. Timeline intervals are deliberately uneven. The playback buttons visit dated milestones. No year zero is stored.
4. **Warfare** opens an archive of conflicts, operations, diplomatic events and a separately labelled Vedic tradition. Search by a place, participant, date or event. Use the archive to distinguish records sharing a marker, including the three battles at Panipat. Markers span the chosen era. Warfare playback steps through dated events. A moving dashed link shows direction between documented campaign points only.
5. Use **Map layers** to adjust visibility and opacity. The book icon opens the legend, limitations and source links. Open the mode menu to start **Alternate History**. To return, save first if you want to keep the game.
6. Drag or pinch the map. On desktop, focus the map for arrow keys and + or −. WebGL 2 browsers support a north reset, rotation and an optional exaggerated terrain view. The 2D canvas rendering path retains the layers, pan, zoom, campaign arrows, selection and strategy overlay on systems without WebGL 2.

## Play the 3D world

Start with **Imphal, Manipur**. Search for it, open the city and choose **Enter World**. You confirm a fictional Alternate History game, then arrive on foot with an empty bag.

A one-minute route through the first settlement:

1. Walk down the path to the water. Hold left click on a tree and on a loose rock until you have six timber and one stone.
2. Press **I**. Craft a shelter kit (4 timber) and a hoe (2 timber, 1 stone).
3. Press **B**, pick **First shelter** and click dry, level ground.
4. Walk up to Tomba, press **E** and invite them to settle.
5. Press **B**, pick **Farm plot** and aim at grass beside the water. The card shows 25 treasury, farming 43 → 55 and woodland 76 → 71 before you confirm.
6. Press **E** on the plot to assign the farmer. Press **C** to rise above the same land, then **Next year**.
7. Press **M** and choose **Save and return**. Load the save later and choose **Resume World**.

| Key                 | Action                    | Key          | Action                 |
| ------------------- | ------------------------- | ------------ | ---------------------- |
| W A S D             | Walk                      | I            | Bag and crafting       |
| Mouse or arrow keys | Look                      | B            | Blueprints             |
| Shift               | Sprint                    | R            | Turn a blueprint       |
| Space               | Jump, swim up             | 1–9 or wheel | Choose a slot          |
| Left click or F     | Hold to gather            | V            | First or third person  |
| Right click or G    | Place, eat                | C            | Overhead strategy view |
| E                   | Talk, use, work on a site | M or Esc     | Map of India, menu     |

On a touch screen, use the stick to walk, drag anywhere to look, and the Gather, Place, Use and Jump buttons. If the browser refuses mouse capture, drag to look and hold still to gather. In the overhead view, drag to orbit, scroll or pinch to zoom, and click people, farms and buildings.

### How the two layers fit together

There is one economy and one annual clock. The walkable world, the overhead view and the map all act on it.

- **Civic projects.** A farm plot, well, market, school, care house, watch post, study hall, guest hall, workshop, paved lane, grove, railway halt or solar court applies one existing project when you confirm it, once. The project, the materials and the land change together or not at all.
- **Physical structures.** Loose blocks, the first shelter, homes, the granary, bridges and gates leave the national indices alone.
- **Harvests** fill the village store. They never raise the national farming index again.
- **Local time** covers daylight, crops and schedules. It never moves the civil year. Only **Next year** does, by exactly one year, skipping year zero and stopping at 2100.
- **Residents.** Up to 12 people represent the town. Newcomers arrive when there are free beds and stored grain. They work as farmers, builders, gatherers, merchants, teachers, healers and guards, keep hours, and explain when a route is blocked.
- **Years show on the ground.** A dry year yellows the grass and slows crops. A wet year brings showers and speeds them.
- **Relaxed building** is the default. **Survival** adds health, stamina and hunger. A setback costs time, never belongings.

Local rules, recipes, costs and unlocks are in `lib/world/rules.ts`.

### Where you can go

| Location                      | Kind                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Imphal                        | Hand-tuned valley. Labelled _Fictional reconstruction_                                                                                                                   |
| Kohima                        | Hand-tuned terraced ridge with dry-stone walls and gabled houses. Labelled _Fictional reconstruction_                                                                    |
| Every other listed settlement | Regional landscape chosen from the state and local elevation: river plain, plateau, dry country, coast, mountain valley, ridge or valley. Labelled _Generated landscape_ |

None of these are models of real streets, buildings or battle positions. Coordinates are modern locators. The skyline follows the local elevation tiles, about 2 km per pixel, at each true compass bearing. The ground you walk on is generated. Each world stores its terrain survey and generator version, so later updates cannot move what you built. Towns in one game share your bag, the map and the economy. Settle another town on the map with the existing project, then enter it.

### Graphics and fallback

The 3D bundle loads on first entry only and is not part of the atlas page. It needs WebGL 2. Without it, **Enter World** explains why it is unavailable, and the 2D canvas map and the strategy game work as before. If the bundle fails to load, you can retry or return to the map.

**Light**, **Balanced** and **High** are in the menu, with live frame time, draw calls, triangles, chunks and memory. If the first seconds run slowly, the game switches to Light once and says so.

## What is included

| Dataset          | Scope                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geography        | 28 states, 8 union territories, 5,901 selected settlements, clipped river, lake, road and rail networks                                                                                     |
| Physical map     | Locally rendered multiscale raster relief, bathymetry, independent elevation tiles and finer relief around Imphal and Kohima                                                                |
| Historical atlas | 43 overlapping, sourced windows and 18 regional geometry extracts from 500 BCE to 1900 CE                                                                                                   |
| Conflict archive | 62 dated entries including nine contextual records, an additional undated tradition and eight schematic campaign connections                                                                |
| Heritage         | 23 selected regional sites and landscapes, including entries in all eight northeastern states                                                                                               |
| Thematic points  | Selected agricultural export clusters, major ports, natural heritage areas and three examples of mineral occurrences in Odisha                                                              |
| Simulation       | A single fictional polity, annual turns, regional influence, policies, settlements, economic indicators, diplomacy, seven standings, four paths to prosperity and local saving through 2100 |
| 3D world         | Bounded 256 × 256 block districts with editable terrain, crafting, 17 buildings, farms, residents and an overhead view of the same land                                                     |

Coverage is selective. The app is a regional learning tool. It cannot resolve village boundaries, streets, individual battle positions or legal territorial claims. The atlas uses present-day terrain for all dates. There is no continuous ancient frontier series, complete war catalogue, live weather, national economic time series, precise troop routing or calibrated population forecast. Alternative futures exist only as hypothetical scenarios. See [SOURCES.md](SOURCES.md) for provenance and licenses.

## Simulation rules

The engine in `lib/simulation.ts` is a pure reducer. Start from any civil year through 2099, choose a suggested polity or name a fictional one, choose a settlement and enter an integer seed. Modern place names serve as locators. Every game starts with the same fictional endowment. Polity names and real census counts never initialize the model.

Each turn draws a seeded rainfall shock and computes water, food, welfare, net migration, population, production income, upkeep, stability, research, trade and influence. Project costs and direct effects are in the project catalogue. Growth depends on welfare. Tax increases yield more treasury income and depress stability. Farm expansion consumes woodland. Education contributes to technology. Treaties require trust. Strategic contests use a seeded success probability and can reduce stability and influence. The neighbouring league is an abstract opponent. Culture, trade routes, a truce, a three-year frontier contest, clean energy and climate works extend the catalogue. Their fields are absent until used, so earlier games continue with identical results. Territory is illustrated with influence circles, with arcs between settlements. These symbols do not imply surveyed land ownership or specific trade routes.

Annual turns use a Web Worker with a synchronous fallback. The RNG state, not just its initial seed, is stored with the game. Reset recreates the starting conditions as a new campaign, so it never overwrites an earlier save. Port availability uses a small explicit list. The rail unlock in 1853 is a game rule. Health, welfare, urbanization and employment indices are illustrative scores.

### Saves

Saves use IndexedDB and stay in one browser on one device. There is no account or sync.

- Each campaign has its own identity and slot, even when two share a seed. A save holds the annual game with its RNG, your bag, and for every visited town the changed blocks, farms, buildings, residents and their work, local clock, position and camera. All of it is written in one transaction.
- The previous good save is kept. If the newest copy is damaged, the game loads the one before it and says so. Damaged data is never deleted.
- The single slot from the first release (`bharatciv:1`) still loads. It is only ever read. Your next save creates a new copy in the current format.
- If a write fails, the game keeps running and offers to try again. Leaving with unsaved changes always asks first.

## Development

| Path                                                | Responsibility                                                                                     |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| app                                                 | Next.js App Router entry, typography, layout and responsive styles                                 |
| components/Map.tsx                                  | MapLibre camera and event handling, deck.gl simulation overlays and terrain                        |
| components/CanvasMap.tsx                            | Projected Path2D and raster renderer with touch and keyboard handling                              |
| lib/style.ts, lib/labels.ts, lib/spatial.ts         | Cartography, collision handling and geographic buckets                                             |
| components/Header.tsx, Panel.tsx, Timeline.tsx      | Search, selection, source panels, layer controls and date comparison                               |
| lib/atlas.ts, lib/store.ts                          | Typed atlas entries, timeline transforms and Zustand actions                                       |
| lib/controller.ts, lib/saves.ts                     | The only owner of the annual clock, worker, orders, world entry and saves                          |
| lib/civilization.ts                                 | Standings, paths to prosperity and before-and-after readings                                       |
| lib/world                                           | Renderer-free 3D world: terrain, blocks, mesher, physics, routes, rules, residents and saved state |
| components/world                                    | Three.js view, input, heads-up display and panels. Loaded on first entry                           |
| components/Setup.tsx, EnterWorld.tsx, WorldGate.tsx | Game setup with a chosen city, entry points and the lazy loader                                    |
| data                                                | Editorial records, URLs, approximate locations and regional catalogue                              |
| public                                              | Local GeoJSON, XYZ tiles, elevation, history extracts and illustration                             |
| scripts                                             | Optional GIS preparation tools, separate from runtime                                              |
| tests                                               | Vitest validation and Playwright interaction tests                                                 |

Add historical windows to `data/periods.ts` with inclusive civil years, representative longitude and latitude, a source and an uncertainty note. Add records to `data/battles.ts` in chronological order. Never enter a guessed year for an undated account. Calendar year zero is reserved exclusively as an internal sentinel outside the dated collection. A route needs a route note and documented endpoints. Historical shapes live separately in `public/history`. Update the available years in `lib/atlas.ts` and review nearby-date thresholds before adding geometry. Review both licenses and historic names before distributing new layers.

### Testing

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The end-to-end suite serves the production export on port 3080 and defines desktop Chromium and mobile Chromium with WebGL disabled. It checks search, campaign details, date comparison, layers, region selection and save/restore. `tests/world.spec.ts` plays the 3D journey with real keyboard, mouse and touch input: gathering, crafting, the shelter, the first farm, a second town, chunk-seam edits, staged building, trade, failed saves, a failed 3D bundle and repeated visits. It is skipped, not passed, in the project without WebGL. Add `?inspect` to the address to expose the handle those tests read.

To use a Chromium that is already installed, set `PLAYWRIGHT_CHROMIUM` to its path and skip the install step.

The unit tests validate administrative geometry, priority locations, all civil years, source fields, renderer style, deterministic outcomes, project restrictions, serialized continuation, terrain determinism, physics, inventory accounting, farm terms, resident work, stale worker replies and save recovery. Tests do not establish historical accuracy or external link availability.

### Vercel

Import the directory containing package.json into a Vercel project or deploy from that directory with the Vercel CLI. The included vercel.json uses the Next.js framework, `npm run build` and the `out` directory. No secrets are needed. Check a preview deployment before assigning a public domain. The included assets are static and are served from the same origin. There is no persistence service for cross-device saves.

### GitHub Pages

Every push to `main` runs `.github/workflows/pages.yml`, which checks, builds and deploys the site to [sudarshanrajkumar.github.io/BharatCivilizationRecap](https://sudarshanrajkumar.github.io/BharatCivilizationRecap/). In the repository settings, the Pages source must be **GitHub Actions**. Pages serves the site from a folder, so the workflow builds with that folder name. To do the same by hand:

```sh
NEXT_PUBLIC_BASE_PATH=/BharatCivilizationRecap npm run build
```

Leave the variable unset for local use and for Vercel.

## Design notes

The reference at [USA Civilization](https://karpathy.ai/usaciv/) was inspected visually. Its interface showed a hex map, national indicators, city/state search, map lenses, minimap and almanac. Its help described pan, scroll and pinch zoom, keyboard controls and click-through panels. No assumption was made about its internal renderer or backend. BharatCiv uses an independent implementation, Indian data and original art direction.
