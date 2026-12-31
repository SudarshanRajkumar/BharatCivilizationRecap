import { test, expect, type Page } from '@playwright/test'
import * as simulation from '../lib/simulation'
// The walkable world in a real WebGL 2 browser, driven with the keyboard and mouse. State is only read
// through the ?inspect handle, never changed by it, except where a test says so.
type Inspect = {
  bharat: {
    session: {
      gen: {
        plot: { x: number; z: number }
        shore: { x: number; z: number }
        starters: [number, number][]
        outcrop: [number, number, number][]
        column(x: number, z: number): { h: number }
      }
      world: {
        get(x: number, y: number, z: number): number
        ground(x: number, z: number, y?: number): number
      }
      body: { x: number; y: number; z: number; grounded: boolean }
      state: {
        player: { x: number; y: number; z: number; yaw: number; pitch: number }
        camera: { mode: string; strategy: boolean }
        people: {
          id: number
          name: string
          x: number
          y: number
          z: number
          citizen: boolean
          farm?: number
          task: string
        }[]
        farms: { id: number; x: number; y: number; z: number; cells: number[]; cycles: number }[]
        buildings: {
          id: number
          kind: string
          placed: number
          total: number
          x: number
          y: number
          z: number
        }[]
        store: Record<string, number>
        edits: Record<string, Record<string, number>>
        clock: number
      }
      kit: { slots: ({ item: string; n: number } | null)[]; selected: number }
      look: { x: number; y: number; z: number }
    }
    view: {
      stats(): { calls: number; triangles: number; chunks: number; ms: number }
      renderer: { info: { memory: { geometries: number; textures: number } } }
    }
  }
}
const read = <T>(page: Page, fn: (s: Inspect['bharat']['session']) => T) =>
  page.evaluate(`(${fn.toString()})(window.bharat.session)`) as Promise<T>
const count = (page: Page, item: string) =>
  page.evaluate(
    (k) =>
      (window as unknown as Inspect).bharat.session.kit.slots.reduce(
        (n, a) => n + (a?.item === k ? a.n : 0),
        0
      ),
    item
  )
const treasury = (page: Page) => page.locator('.chips3 b').first()

async function openCity(page: Page, name: string) {
  await page.getByLabel('Search atlas').fill(name)
  await page
    .getByRole('button', { name: new RegExp('^' + name + ' .*(Capital / seat|Settlement)$') })
    .first()
    .click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
}
async function ready(page: Page) {
  await expect(page.getByRole('toolbar', { name: 'Hotbar' })).toBeVisible({ timeout: 45_000 })
}
async function start(page: Page, name = 'Imphal') {
  await openCity(page, name)
  await page.getByRole('button', { name: 'Enter World' }).click()
  await page.getByRole('button', { name: 'Start and enter ' + name }).click()
  await ready(page)
}
/** Turns with real mouse movement until the crosshair is on a point. */
async function lookAt(page: Page, x: number, y: number, z: number) {
  for (let i = 0; i < 6; i++) {
    const off = await page.evaluate(
      ([x, y, z]) => {
        const { body: b, state } = (window as unknown as Inspect).bharat.session,
          p = state.player
        const dx = x - b.x,
          dy = y - (b.y + 1.62),
          dz = z - b.z
        const yaw = Math.atan2(-dx, -dz) - p.yaw
        return {
          yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
          pitch: Math.atan2(dy, Math.hypot(dx, dz)) - p.pitch,
          locked: !!document.pointerLockElement,
        }
      },
      [x, y, z]
    )
    if (Math.abs(off.yaw) < 0.012 && Math.abs(off.pitch) < 0.012) return
    if (!off.locked) {
      await page.locator('.worldCanvas').click({ position: { x: 480, y: 300 } })
      await expect.poll(() => page.evaluate(() => !!document.pointerLockElement)).toBe(true)
      continue
    }
    cursor.x += -off.yaw / 0.0023
    cursor.y += -off.pitch / 0.0023
    await page.mouse.move(cursor.x, cursor.y, { steps: 3 })
    await page.waitForTimeout(60)
  }
}
const cursor = { x: 480, y: 300 }
/** Walks with W toward a point, steering with the mouse. */
async function walkTo(page: Page, x: number, z: number, near = 2.2, seconds = 40) {
  const end = Date.now() + seconds * 1000
  const gap = () =>
    page.evaluate(
      ([x, z]) =>
        Math.hypot(
          x - (window as unknown as Inspect).bharat.session.body.x,
          z - (window as unknown as Inspect).bharat.session.body.z
        ),
      [x, z]
    )
  const eye = () => page.evaluate(() => (window as unknown as Inspect).bharat.session.body.y + 1.2)
  while ((await gap()) > near) {
    if (Date.now() > end) {
      const b = await read(page, (s) =>
        JSON.stringify([
          s.body,
          s.state.player.yaw,
          document.pointerLockElement?.className,
          document.querySelector('.sheet')?.getAttribute('aria-label'),
        ])
      )
      throw new Error('Did not reach ' + x + ', ' + z + ' from ' + b)
    }
    await lookAt(page, x, await eye(), z)
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(Math.min(900, Math.max(120, ((await gap()) - near) * 190)))
    await page.keyboard.up('KeyW')
  }
}
/** Holds the left button on blocks until enough of an item is in the bag. */
async function gather(
  page: Page,
  item: string,
  need: number,
  blocks: number[],
  around: [number, number],
  radius: number
) {
  for (let i = 0; i < 24 && (await count(page, item)) < need; i++) {
    const spot = await page.evaluate(
      ([blocks, [ax, az], radius]) => {
        const { world, body } = (window as unknown as Inspect).bharat.session
        let best: number[] | undefined,
          far = 99
        for (let x = ax - radius; x <= ax + radius; x++)
          for (let z = az - radius; z <= az + radius; z++)
            for (let y = 20; y < 32; y++) {
              // Only blocks a player could see and reach from where they stand.
              if (!blocks.includes(world.get(x, y, z)) || y - body.y > 3.5 || y < body.y - 2.5) continue
              if (
                [
                  world.get(x + 1, y, z),
                  world.get(x - 1, y, z),
                  world.get(x, y, z + 1),
                  world.get(x, y, z - 1),
                ].every((b) => b > 0 && b < 21)
              )
                continue
              const d = Math.hypot(x + 0.5 - body.x, z + 0.5 - body.z) + Math.abs(y - body.y - 1) * 0.6
              if (d < far) {
                far = d
                best = [x, y, z]
              }
            }
        return best
      },
      [blocks, around, radius] as const
    )
    if (!spot) throw new Error('No ' + item + ' near ' + around)
    await walkTo(page, spot[0] + 0.5, spot[2] + 0.5, 2.6)
    await lookAt(page, spot[0] + 0.5, spot[1] + 0.5, spot[2] + 0.5)
    const had = await count(page, item)
    await page.mouse.down()
    await expect
      .poll(() => count(page, item), { timeout: 9000 })
      .toBeGreaterThan(had)
      .catch(() => {})
    await page.mouse.up()
  }
  expect(await count(page, item)).toBeGreaterThanOrEqual(need)
}
const errors: string[] = []
test.describe('Imphal in 3D', () => {
  test.use({ viewport: { width: 960, height: 600 } })
  test.beforeEach(async ({ page }, info) => {
    test.skip(
      info.project.name !== 'desktop',
      'This project runs with WebGL disabled. See browser.spec.ts for the fallback.'
    )
    errors.length = 0
    cursor.x = 480
    cursor.y = 300
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.addInitScript(() => localStorage.setItem('bharatciv:quality', 'light'))
    await page.goto('/?inspect')
    await expect(page.getByRole('textbox', { name: 'Search atlas' })).toBeVisible()
  })
  test.afterEach(() => expect(errors).toEqual([]))

  test('from empty hands to a saved, working farm', async ({ page }) => {
    test.setTimeout(240_000)
    // Cancel once: the same city and date come back.
    await openCity(page, 'Imphal')
    await page.getByRole('button', { name: 'Enter World' }).click()
    await expect(page.getByLabel('Home settlement')).toHaveValue('1269771')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('heading', { name: 'Imphal', exact: true })).toBeVisible()
    await expect(page.getByLabel('Select year and era').getByText('2026 CE', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Enter World' }).click()
    await page.getByRole('button', { name: 'Start and enter Imphal' }).click()
    await ready(page)
    await expect(page.getByRole('heading', { name: 'Imphal Valley' })).toBeVisible()
    await expect(page.getByText('Fictional reconstruction')).toBeVisible()
    await expect(treasury(page)).toHaveText('180')
    expect(await read(page, (s) => s.kit.slots.every((a) => !a))).toBe(true)

    // Walk, jump and switch cameras.
    const from = await read(page, (s) => ({ ...s.state.player }))
    await lookAt(page, from.x + 6, from.y, from.z - 6)
    await page.keyboard.press('KeyV')
    await expect.poll(() => read(page, (s) => s.state.camera.mode)).toBe('third')
    await page.keyboard.press('KeyV')
    await page.keyboard.down('Space')
    await expect.poll(() => read(page, (s) => s.body.y), { intervals: [30] }).toBeGreaterThan(from.y + 0.5)
    await page.keyboard.up('Space')

    // Gather by hand.
    const spots = await read(page, (s) => ({ trees: s.gen.starters, rocks: s.gen.outcrop }))
    await gather(page, 'stone', 1, [3], [spots.rocks[0][0], spots.rocks[0][1]], 3)
    await gather(page, 'wood', 6, [8], spots.trees[1], 5)

    // An impossible recipe is refused and costs nothing.
    await page.keyboard.press('KeyI')
    const bag = page.getByRole('dialog', { name: 'Bag and crafting' })
    await bag.getByRole('button', { name: /^Stone pick/ }).click({ force: true })
    await expect(page.getByRole('log')).toContainText(/Needs .* more/)
    expect(await count(page, 'wood')).toBeGreaterThanOrEqual(6)
    await bag.getByRole('button', { name: /^Shelter kit/ }).click()
    await expect.poll(() => count(page, 'shelterKit')).toBe(1)
    await bag.getByRole('button', { name: /^Hoe/ }).click()
    await expect.poll(() => count(page, 'hoe')).toBe(1)
    await page.keyboard.press('Escape')
    await expect(bag).toBeHidden()

    // A bad spot is explained and free. A good one raises the shelter once.
    const plot = await read(page, (s) => s.gen.plot)
    await walkTo(page, plot.x - 9, plot.z + 9, 1.5)
    await page.keyboard.press('KeyB')
    await page.getByRole('button', { name: /^First shelter/ }).click()
    const here = await read(page, (s) => ({ ...s.state.player }))
    await lookAt(page, here.x + 2, here.y - 0.1, here.z)
    await expect(page.locator('.verdict')).toHaveText('Step out of the outline first')
    await expect(page.getByRole('button', { name: /^Confirm/ })).toBeDisabled()
    await page.mouse.down()
    await page.mouse.up()
    expect(await count(page, 'shelterKit')).toBe(1)
    expect(await read(page, (s) => s.state.buildings.length)).toBe(0)
    // Look around for level ground, as a player would, until the card accepts a spot.
    for (const [dx, dz] of [
      [-6, 0],
      [-6, 5],
      [-7, -5],
      [0, 7],
      [-1, -8],
      [6, 6],
    ]) {
      const ground = await page.evaluate(
        ([x, z, y]) =>
          (window as unknown as Inspect).bharat.session.world.ground(
            Math.floor(x),
            Math.floor(z),
            Math.floor(y) + 3
          ) + 1,
        [here.x + dx, here.z + dz, here.y]
      )
      await lookAt(page, here.x + dx, ground, here.z + dz)
      await page.waitForTimeout(350)
      if ((await page.locator('.verdict').innerText()) === 'This spot works') break
    }
    await expect(page.locator('.verdict')).toHaveText('This spot works')
    await page.mouse.down()
    await page.mouse.up()
    await expect.poll(() => read(page, (s) => s.state.buildings.map((b) => b.kind))).toEqual(['shelter'])
    await expect(treasury(page)).toHaveText('180')

    // Invite the farmer.
    // They pace between the pavilion and the bank, and stop once the player walks up.
    const prompt = page.locator('.prompt', { hasText: 'Talk to Tomba' })
    for (let i = 0; i < 6 && !(await prompt.isVisible()); i++) {
      const farmer = await read(page, (s) => ({ ...s.state.people[0] }))
      await walkTo(page, farmer.x, farmer.z, 2.4)
      const now = await read(page, (s) => ({ ...s.state.people[0] }))
      await lookAt(page, now.x, now.y + 1.2, now.z)
      await page.waitForTimeout(300)
    }
    await expect(prompt).toBeVisible()
    await page.keyboard.press('KeyE')
    const talk = page.getByRole('dialog', { name: 'Conversation' })
    await expect(talk).toBeVisible()
    await talk.getByRole('button', { name: 'Where is the water?' }).click()
    await expect(talk.locator('blockquote')).toContainText('within five steps')
    await talk.getByRole('button', { name: /^Invite Tomba/ }).click()
    await expect.poll(() => read(page, (s) => s.state.people[0].citizen)).toBe(true)
    await page.keyboard.press('Escape')

    // Till the plot. A second click cannot pay twice.
    await walkTo(page, plot.x - 2, plot.z + 5, 1.4)
    await page.keyboard.press('KeyB')
    await page.getByRole('button', { name: /^Farm plot/ }).click()
    await lookAt(page, plot.x + 1.5, 20.95, plot.z + 1.5)
    const card = page.locator('.planCard')
    await expect(card).toContainText('Treasury 180 → 155')
    await expect(card).toContainText('Farming 43 → 55')
    await expect(card).toContainText('Woodland 76 → 71')
    await expect(page.locator('.verdict')).toHaveText('This spot works')
    await page.mouse.dblclick(cursor.x, cursor.y)
    await expect(treasury(page)).toHaveText('155')
    expect(await read(page, (s) => s.state.farms.length)).toBe(1)

    // Assign the farmer from the overhead view and advance one year.
    const stand = await read(page, (s) => ({ ...s.state.player }))
    await page.keyboard.press('KeyC')
    await page.getByRole('tab', { name: 'People' }).click()
    await page.getByLabel('Plot for Tomba').selectOption({ label: 'Farm 1' })
    await page.getByRole('tab', { name: 'The year' }).click()
    await page.getByRole('button', { name: 'Next year' }).click()
    await expect(page.locator('.strategy')).toContainText('2027 CE')
    await expect(page.locator('.report')).toContainText('Treasury')
    await page.waitForTimeout(1500)
    await expect(page.locator('.strategy .panelHead')).toContainText('2027 CE')
    await expect
      .poll(() => read(page, (s) => s.state.farms[0].cells.filter((c) => c >= 0).length), { timeout: 60_000 })
      .toBeGreaterThan(2)
    await page.keyboard.press('KeyC')
    await expect.poll(() => read(page, (s) => s.state.camera.strategy)).toBe(false)
    const back = await read(page, (s) => ({ ...s.state.player }))
    expect(Math.hypot(back.x - stand.x, back.y - stand.y, back.z - stand.z)).toBeLessThan(0.05)

    // Save, leave, reload the browser and resume.
    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Save and return' }).click()
    const resume = page.getByRole('button', { name: /Resume World · Imphal/ })
    await expect(resume).toBeFocused()
    await expect(page.getByRole('status')).toContainText('Saved locally · 2027 CE')
    await page.reload()
    await page.getByLabel('Switch mode').click()
    await page.getByRole('button', { name: /Alternate History/ }).click()
    await page.getByRole('button', { name: 'Load', exact: true }).click()
    await expect(page.getByText(/2027 CE · Turn 1$/)).toBeVisible()
    await resume.click()
    await ready(page)
    const after = await read(page, (s) => ({
      player: { ...s.state.player },
      farms: s.state.farms.length,
      tilled: s.world.get(s.state.farms[0].x, s.state.farms[0].y, s.state.farms[0].z),
      job: s.state.people[0].farm === s.state.farms[0].id,
      kinds: s.state.buildings.map((b) => [b.kind, b.placed === b.total]),
    }))
    expect(after).toMatchObject({ farms: 1, tilled: 17, job: true, kinds: [['shelter', true]] })
    expect(Math.hypot(after.player.x - back.x, after.player.z - back.z)).toBeLessThan(0.05)
    expect(after.player.yaw).toBeCloseTo(back.yaw, 3)
    expect(await count(page, 'hoe')).toBe(1)
    await expect(treasury(page)).not.toHaveText('180')
  })

  test('enters owned towns without a second charge, including places beyond the short list', async ({
    page,
  }) => {
    test.setTimeout(150_000)
    // The home list shows 130 places. Moirang is far below them and must still be found by its ID.
    await openCity(page, 'Moirang')
    await page.getByRole('button', { name: 'Enter World' }).click()
    await expect(page.getByLabel('Home settlement').locator('option:checked')).toHaveText('Moirang · MN')
    // A polity suggestion asks before it moves a chosen city.
    await page.getByRole('button', { name: 'Republic of India', exact: true }).click()
    await page.getByRole('button', { name: 'Keep Moirang' }).click()
    await expect(page.getByLabel('Home settlement').locator('option:checked')).toHaveText('Moirang · MN')
    await page.getByRole('button', { name: 'Start and enter Moirang' }).click()
    await ready(page)
    await expect(page.getByText('Generated landscape · Manipur')).toBeVisible()
    await expect(treasury(page)).toHaveText('180')
    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Return without saving' }).click()
    await expect(page.getByRole('button', { name: /Resume World · Moirang/ })).toBeFocused()

    // An unowned town explains itself. Founding is charged once, entering never.
    await page.getByLabel('Search atlas').fill('Kohima')
    await page.getByRole('button', { name: /^Kohima Nagaland/ }).click()
    await expect(page.getByText(/Kohima is not yours yet/)).toBeVisible()
    await page.getByRole('button', { name: /^Settle a town/ }).click()
    await expect(page.locator('.metrics div', { hasText: /^Treasury/ }).locator('b')).toHaveText('130')
    for (const label of ['Enter World · Kohima', 'Resume World · Kohima']) {
      await page.getByRole('button', { name: label }).click()
      await ready(page)
      await expect(page.getByRole('heading', { name: 'Kohima Ridge' })).toBeVisible()
      await expect(treasury(page)).toHaveText('130')
      await page.keyboard.press('KeyM')
      await page.getByRole('button', { name: 'Return without saving' }).click()
      await expect(page.getByRole('button', { name: /Resume World · Kohima/ })).toBeVisible()
    }
  })

  test('edits across a chunk seam survive a full reload', async ({ page }) => {
    test.setTimeout(150_000)
    await start(page)
    const { x, y, z } = await read(page, (s) => ({ ...s.state.player }))
    const seam = Math.ceil(x / 16) * 16
    expect(seam - x).toBeLessThan(4)
    const cells = [seam - 1, seam].map((cx) => [cx, Math.floor(z) - 1] as const)
    const top = (cx: number, cz: number) =>
      page.evaluate(
        ([cx, cz]) => (window as unknown as Inspect).bharat.session.world.ground(cx, cz, 30),
        [cx, cz]
      )
    const tops: number[] = []
    for (const [cx, cz] of cells) {
      const t = await top(cx, cz)
      await lookAt(page, cx + 0.5, t + 0.98, cz + 0.5)
      await page.mouse.down()
      await expect.poll(() => top(cx, cz), { timeout: 9000, intervals: [60] }).toBeLessThan(t)
      await page.mouse.up()
      tops.push(await top(cx, cz))
    }
    // One valid drop for every block that left the ground.
    const soil = await count(page, 'soil')
    expect(soil).toBeGreaterThanOrEqual(2)
    expect(soil).toBe(await read(page, (s) => (s.state as unknown as { gathered: number }).gathered))
    // Put one back with the right button. It costs exactly one.
    await page.keyboard.press('Digit1')
    await lookAt(page, cells[1][0] + 0.5, tops[1] + 0.98, cells[1][1] + 0.5)
    await page.mouse.click(cursor.x, cursor.y, { button: 'right' })
    await expect.poll(() => top(...cells[1])).toBe(tops[1] + 1)
    expect(await count(page, 'soil')).toBe(soil - 1)
    // Standing room is protected.
    await lookAt(page, x + 0.1, y - 0.02, z - 0.1)
    await page.mouse.click(cursor.x, cursor.y, { button: 'right' })
    await expect(page.getByRole('log')).toContainText('You are standing there')
    expect(await count(page, 'soil')).toBe(soil - 1)

    // Menus never touch the ground behind them, and held keys are released.
    const edits = await read(page, (s) => JSON.stringify(s.state.edits))
    await page.keyboard.down('KeyW')
    await page.keyboard.press('KeyI')
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^Slot 1,/ })
      .click()
    await page.waitForTimeout(700)
    const still = await read(page, (s) => ({ ...s.state.player }))
    await page.waitForTimeout(500)
    expect(await read(page, (s) => ({ ...s.state.player }))).toEqual(still)
    await page.keyboard.up('KeyW')
    await page.keyboard.press('Escape')
    expect(await read(page, (s) => JSON.stringify(s.state.edits))).toBe(edits)

    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Save and return' }).click()
    await expect(page.getByRole('status')).toContainText('Saved locally')
    await page.reload()
    await openCity(page, 'Imphal')
    await page.getByRole('button', { name: 'Enter World' }).click()
    await page
      .locator('.saves')
      .getByRole('button', { name: /^River League/ })
      .click()
    await page.getByRole('button', { name: /Resume World · Imphal/ }).click()
    await ready(page)
    expect([await top(...cells[0]), await top(...cells[1])]).toEqual([tops[0], tops[1] + 1])
    expect(await count(page, 'soil')).toBe(soil - 1)
  })

  test('explains missing funds and matches the annual engine', async ({ page }) => {
    test.setTimeout(120_000)
    await openCity(page, 'Imphal')
    await page.getByRole('button', { name: 'Enter World' }).click()
    await page.getByLabel('Starting year').fill('1650')
    await page.getByRole('button', { name: 'Start and enter Imphal' }).click()
    await ready(page)
    let game = simulation.start(
      'River League',
      { name: 'Imphal', pos: [93.9442, 24.80805], id: 1269771 },
      1650,
      42
    )
    await page.keyboard.press('KeyC')
    await page.getByRole('button', { name: 'Next year' }).click()
    await expect(page.locator('.strategy .panelHead')).toContainText('1651 CE')
    game = simulation.apply(game, { type: 'step' })
    await page.getByRole('tab', { name: 'Policy' }).click()
    while (game.treasury >= 26) {
      await page.getByRole('button', { name: /^Support the arts/ }).click()
      game = simulation.apply(game, { type: 'build', key: 'culture' })
      await expect(treasury(page)).toHaveText(String(game.treasury))
    }
    if (game.treasury >= 25) {
      await page.getByRole('button', { name: /^Send envoys/ }).click()
      game = simulation.apply(game, { type: 'build', key: 'trust' })
    }
    await page.getByRole('tab', { name: 'The year' }).click()
    await page.keyboard.press('KeyC')
    // Setup shortcut: the hoe is handed over so this test can stay on funding.
    await page.evaluate(
      () => ((window as unknown as Inspect).bharat.session.kit.slots[0] = { item: 'hoe', n: 1 })
    )
    const plot = await read(page, (s) => s.gen.plot)
    await walkTo(page, plot.x - 2, plot.z + 5, 1.4)
    await page.keyboard.press('KeyB')
    await page.getByRole('button', { name: /^Farm plot/ }).click()
    await lookAt(page, plot.x + 1.5, 20.95, plot.z + 1.5)
    await expect(page.locator('.verdict')).toHaveText('Insufficient funds')
    await page.mouse.click(cursor.x, cursor.y)
    expect(await read(page, (s) => s.state.farms.length)).toBe(0)
    await expect(treasury(page)).toHaveText(String(game.treasury))
    await page.keyboard.press('Escape')
    // The saved annual game equals a plain reducer run with the same seed and orders.
    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Save and return' }).click()
    await expect(page.getByRole('status')).toContainText('Saved locally')
    const saved = await page.evaluate(
      () =>
        new Promise((done, fail) => {
          const open = indexedDB.open('keyval-store')
          open.onerror = () => fail(open.error)
          open.onsuccess = () => {
            const all = open.result.transaction('keyval').objectStore('keyval').getAll()
            all.onsuccess = () => done(all.result.map((r: { game: unknown }) => r.game))
          }
        })
    )
    expect(saved).toEqual([JSON.parse(JSON.stringify(game))])
  })

  test('keeps the session when a save fails, then recovers', async ({ page }) => {
    test.setTimeout(120_000)
    await start(page)
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      ;(window as unknown as { repair: () => void }).repair = () => (IDBObjectStore.prototype.put = put)
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('Full', 'QuotaExceededError')
      }
    })
    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Save and return' }).click()
    await expect(page.getByRole('alertdialog')).toContainText('The save did not complete')
    await page.getByRole('button', { name: 'Keep playing' }).click()
    await expect(page.getByRole('toolbar', { name: 'Hotbar' })).toBeVisible()
    await page.evaluate(() => (window as unknown as { repair: () => void }).repair())
    await page.keyboard.press('KeyM')
    await page.getByRole('button', { name: 'Save and return' }).click()
    await expect(page.getByRole('status')).toContainText('Saved locally')
  })

  test('looks by dragging when the browser refuses mouse capture', async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.requestPointerLock = () =>
        Promise.reject(new DOMException('No', 'NotAllowedError'))
    })
    await page.reload()
    await start(page)
    const canvas = page.locator('.worldCanvas')
    await canvas.click({ position: { x: 480, y: 300 } })
    await expect(page.getByRole('log')).toContainText('drag to look')
    const yaw = await read(page, (s) => s.state.player.yaw)
    await page.mouse.move(480, 300)
    await page.mouse.down()
    await page.mouse.move(640, 320, { steps: 6 })
    await page.mouse.up()
    expect(Math.abs((await read(page, (s) => s.state.player.yaw)) - yaw)).toBeGreaterThan(0.4)
  })

  test('grows from the overhead view: staged building, a builder, a civic project and trade', async ({
    page,
  }) => {
    test.setTimeout(200_000)
    await openCity(page, 'Imphal')
    await page.getByRole('button', { name: 'Enter World' }).click()
    await page.getByLabel('Starting year').fill('1650')
    await page.getByRole('button', { name: 'Start and enter Imphal' }).click()
    await ready(page)
    // Materials are handed over here. Gathering and crafting have their own test.
    await page.evaluate(() => {
      const { kit } = (window as unknown as Inspect).bharat.session
      ;[
        ['shelterKit', 1],
        ['wood', 20],
        ['stone', 20],
        ['thatch', 10],
        ['plank', 10],
        ['fibre', 8],
      ].forEach(([item, n], i) => (kit.slots[i] = { item: item as string, n: n as number }))
    })
    await page.keyboard.press('KeyC')
    /** Picks a blueprint, points at the ground with the real mouse and clicks. */
    const raise = async (name: string, dx: number, z: number, verdict = 'This spot works') => {
      await page.keyboard.press('KeyB')
      await page
        .getByRole('dialog')
        .getByRole('button', { name: new RegExp('^' + name) })
        .click()
      const at = await page.evaluate(
        async ([dx, z]) => {
          type V = {
            project(c: unknown): { x: number; y: number }
            constructor: new (x: number, y: number, z: number) => V
          }
          const app = (
            window as unknown as {
              bharat: {
                session: {
                  gen: { channel(z: number): number }
                  world: { ground(x: number, z: number, y: number): number }
                }
                view: { target: V; camera: unknown }
                find(x: number, z: number): void
              }
            }
          ).bharat
          const x = Math.round(app.session.gen.channel(z)) + dx
          app.find(x, z)
          await new Promise((r) => setTimeout(r, 900))
          const v = new app.view.target.constructor(
            x + 0.5,
            app.session.world.ground(x, z, 30) + 1,
            z + 0.5
          ).project(app.view.camera)
          return { x: ((v.x + 1) / 2) * 960, y: ((1 - v.y) / 2) * 600 }
        },
        [dx, z] as const
      )
      await page.mouse.move(at.x, at.y, { steps: 3 })
      await expect(page.locator('.verdict')).toHaveText(verdict)
      if (verdict === 'This spot works') await page.mouse.click(at.x, at.y)
    }
    await raise('First shelter', -20, 172)
    await expect.poll(() => read(page, (s) => s.state.buildings.length)).toBe(1)
    // Tomba moves in and is put to work as a builder.
    await page.getByRole('tab', { name: 'People' }).click()
    await page.getByRole('button', { name: 'Invite to settle' }).click()
    await page.getByLabel('Work for Tomba').selectOption('builder')

    // A home is physical. It starts as an empty site and the builder raises it stage by stage.
    await raise('Family home', -20, 176, 'Too close to First shelter')
    await page.keyboard.press('Escape')
    await raise('Family home', -20, 180)
    await expect.poll(() => read(page, (s) => s.state.buildings.length)).toBe(2)
    await expect(treasury(page)).toHaveText('180')
    await expect
      .poll(() => read(page, (s) => s.state.buildings[1].placed), { timeout: 40_000 })
      .toBeGreaterThan(4)
    expect(await read(page, (s) => s.state.buildings[1].placed < s.state.buildings[1].total)).toBe(true)
    await expect(page.locator('.strategy')).toContainText('Raising the family home')

    // A civic building changes the annual game exactly once, when it is confirmed.
    await raise('Market stall', -31, 164)
    await expect.poll(() => read(page, (s) => s.state.buildings.length)).toBe(3)
    await expect(treasury(page)).toHaveText('158')

    // Lend a hand on foot, then trade. Goods move, the treasury does not.
    await page.keyboard.press('KeyC')
    const stall = await read(page, (s) => ({ ...s.state.buildings[2] }))
    // Along the bank path, around the new buildings.
    for (const z of [188, 176, 166]) {
      const x = await page.evaluate(
        (z) =>
          (
            window as unknown as { bharat: { session: { gen: { channel(z: number): number } } } }
          ).bharat.session.gen.channel(z) - 11,
        z
      )
      await walkTo(page, x, z, 2)
    }
    await walkTo(page, stall.x + 8.5, stall.z + 2.5, 1.4)
    await expect(page.locator('.prompt')).toContainText('Work on the market stall')
    for (
      let i = 0;
      i < 40 && (await read(page, (s) => s.state.buildings[2].placed < s.state.buildings[2].total));
      i++
    )
      await page.keyboard.press('KeyE')
    await expect(page.getByRole('log')).toContainText('Market stall finished')
    await expect(treasury(page)).toHaveText('158')
    await page.keyboard.press('KeyC')
    await page.getByRole('tab', { name: 'People' }).click()
    await page.getByLabel('Work for Tomba').selectOption('merchant')
    await page.keyboard.press('KeyC')
    await expect(page.locator('.prompt')).toContainText('Trade at the stall')
    await page.keyboard.press('KeyE')
    const wood = await count(page, 'wood'),
      stone = await count(page, 'stone')
    const row = page.locator('.stockRow', { hasText: 'Give 6 timber' })
    await row.getByRole('button', { name: 'Trade' }).click()
    await expect.poll(() => count(page, 'wood')).toBe(wood - 6)
    expect(await count(page, 'stone')).toBeGreaterThanOrEqual(stone + 6)
    await expect(treasury(page)).toHaveText('158')
  })

  test('repeated visits leave no loops, listeners, workers or canvases behind', async ({ page }) => {
    test.setTimeout(200_000)
    await page.addInitScript(() => {
      const w = window as unknown as { tally: Record<string, number> }
      w.tally = { listeners: 0, frames: 0, workers: 0, lost: 0 }
      const live = new Set<string>()
      let ids = 0
      const id = new WeakMap<object, number>()
      const key = (t: unknown, n: string, f: object) => {
        if (!id.has(f)) id.set(f, ++ids)
        return n + ':' + id.get(f) + (t === window ? 'w' : 'd')
      }
      for (const target of [window, document]) {
        const { addEventListener: add, removeEventListener: remove } = target
        target.addEventListener = function (n: string, f: EventListener, o?: AddEventListenerOptions) {
          if (f) live.add(key(target, n, f))
          w.tally.listeners = live.size
          return add.call(target, n, f, o)
        } as typeof add
        target.removeEventListener = function (n: string, f: EventListener, o?: EventListenerOptions) {
          if (f) live.delete(key(target, n, f))
          w.tally.listeners = live.size
          return remove.call(target, n, f, o)
        } as typeof remove
      }
      const raf = window.requestAnimationFrame
      window.requestAnimationFrame = (f) => (w.tally.frames++, raf(f))
      const Native = window.Worker
      window.Worker = class extends Native {
        constructor(...a: ConstructorParameters<typeof Worker>) {
          super(...a)
          if (String(a[0]).includes('_next')) w.tally.workers++
        }
      }
    })
    await page.reload()
    const measure = async () => {
      await page.waitForTimeout(1500)
      return page.evaluate(async () => {
        const w = window as unknown as { tally: { listeners: number; frames: number; workers: number } }
        const before = w.tally.frames
        await new Promise((r) => setTimeout(r, 1000))
        return {
          listeners: w.tally.listeners,
          frames: w.tally.frames - before,
          workers: w.tally.workers,
          canvases: document.querySelectorAll('canvas').length,
        }
      })
    }
    // The same game on the map, before any visit, is the yardstick.
    await page.getByLabel('Switch mode').click()
    await page.getByRole('button', { name: /Alternate History/ }).click()
    await page.getByLabel('Home settlement').selectOption('1269771')
    await page.getByRole('button', { name: 'Start simulation' }).click()
    const first = await measure()
    const leave = async () => {
      await page.keyboard.press('KeyM')
      await page.getByRole('button', { name: 'Return without saving' }).click()
      await expect(page.getByRole('button', { name: /Resume World/ })).toBeVisible()
      return measure()
    }
    let last = first
    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: /(Enter|Resume) World · Imphal/ }).click()
      await ready(page)
      await page.keyboard.press('KeyC')
      await page.getByRole('button', { name: 'Next year' }).click()
      await expect(page.locator('.strategy .panelHead')).toContainText(2027 + i + ' CE')
      await page.keyboard.press('KeyC')
      last = await leave()
    }
    expect(last.canvases).toBe(first.canvases)
    // The warning about unsaved changes is the only listener a visit may leave behind.
    expect(last.listeners).toBeLessThanOrEqual(first.listeners + 1)
    expect(last.frames).toBeLessThan(first.frames * 1.3 + 8)
    expect(last.workers).toBe(1)
  })
})
test.describe('3D availability', () => {
  test('a failed 3D bundle leaves the map and the game usable', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Needs WebGL 2 to reach the bundle')
    test.setTimeout(90_000)
    await page.goto('/?inspect')
    let block = true
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      const r = await route.fetch()
      const text = await r.text()
      if (block && text.includes('WebGLRenderer')) return route.abort()
      return route.fulfill({ response: r, body: text })
    })
    await openCity(page, 'Imphal')
    await page.getByRole('button', { name: 'Enter World' }).click()
    await page.getByRole('button', { name: 'Start and enter Imphal' }).click()
    await expect(page.getByText(/The 3D view could not be loaded/)).toBeVisible()
    await page.getByRole('button', { name: 'Return to the map' }).click()
    await page.getByRole('button', { name: 'Next year' }).click()
    await expect(page.getByText(/2027 CE · Turn 1$/)).toBeVisible()
    block = false
    await page.getByRole('button', { name: /World · Imphal/ }).click()
    await ready(page)
  })
  test('plays by touch', async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'Needs WebGL 2')
    test.setTimeout(120_000)
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 800 },
      hasTouch: true,
      isMobile: true,
      baseURL: 'http://127.0.0.1:3080',
    })
    const page = await ctx.newPage()
    await page.goto('/?inspect')
    await start(page)
    const stick = (await page.getByLabel('Movement stick').boundingBox())!
    const cdp = await ctx.newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    const from = await read(page, (s) => ({ ...s.state.player }))
    const cx = stick.x + stick.width / 2,
      cy = stick.y + stick.height / 2
    await touch('touchStart', cx, cy)
    await touch('touchMove', cx, cy - 40)
    await page.waitForTimeout(1200)
    await touch('touchEnd')
    const to = await read(page, (s) => ({ ...s.state.player }))
    expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(1.5)
    await touch('touchStart', 230, 380)
    for (let i = 1; i < 7; i++) await touch('touchMove', 230 + i * 16, 380)
    await touch('touchEnd')
    expect(Math.abs((await read(page, (s) => s.state.player.yaw)) - to.yaw)).toBeGreaterThan(0.25)
    await page.getByRole('button', { name: 'Blueprints' }).tap()
    await page.getByRole('button', { name: /^First shelter/ }).tap()
    await expect(page.locator('.verdict')).toContainText('Needs 1 shelter kit more')
    await page.getByRole('button', { name: 'Cancel' }).tap()
    await ctx.close()
  })
})
