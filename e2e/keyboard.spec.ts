// Where focus lands and the real tab order need a browser; jsdom only proves handlers fire.

import type { Locator, Page } from '@playwright/test'

import { expect, stableBox, test } from './harness.js'

test('the whole tree is one tab stop', async ({ designer }) => {
  const stops = designer.page.locator('[data-fs-tree-row][tabindex="0"]')
  await expect(stops).toHaveCount(1)
  await expect(stops).toHaveAttribute('data-fs-tree-row', 'root')
})

test('arrows walk the tree and step into containers', async ({ designer }) => {
  await designer.row('root').focus()

  await designer.page.keyboard.press('ArrowDown')
  await expect(designer.row('heading')).toBeFocused()

  await designer.page.keyboard.press('ArrowDown')
  await expect(designer.row('name')).toBeFocused()

  // `name` is a container, so down continues into it.
  await designer.page.keyboard.press('ArrowDown')
  await expect(designer.row('firstName')).toBeFocused()

  await designer.page.keyboard.press('ArrowLeft')
  await expect(designer.row('name')).toBeFocused()

  await designer.page.keyboard.press('ArrowRight')
  await expect(designer.row('firstName')).toBeFocused()
})

test("WORK-SHELL-14: in a host's modal, Escape clears the selection before it closes the modal", async ({
  designer,
}) => {
  const { page } = designer
  await page.evaluate(() => {
    const shell = document.querySelector('.fs-shell')
    const modal = document.createElement('dialog')
    modal.id = 'host-modal'
    let app = shell
    while (app?.parentElement && app.parentElement !== document.body) app = app.parentElement
    document.body.append(modal)
    if (app) modal.append(app)
    modal.showModal()
  })
  const modal = page.locator('#host-modal')

  await designer.row('heading').click()
  await page.keyboard.press('Delete')
  await expect(designer.row('heading')).toHaveCount(0)
  await page.keyboard.press('Control+z')
  await expect(designer.row('heading')).toHaveCount(1)

  await designer.row('heading').click()
  await expect(designer.row('heading')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Escape')
  await expect(designer.row('heading')).toHaveAttribute('aria-selected', 'false')
  await expect(modal).toHaveJSProperty('open', true)

  // A pane divider has nothing to abandon either.
  await page.getByRole('separator').first().focus()
  await page.keyboard.press('Escape')
  await expect(modal).toHaveJSProperty('open', false)
})

test('Home and End reach the ends', async ({ designer }) => {
  await designer.row('name').focus()

  await designer.page.keyboard.press('End')
  await expect(designer.row('submit')).toBeFocused()

  await designer.page.keyboard.press('Home')
  await expect(designer.row('root')).toBeFocused()
})

test('focus selects, so the panels follow the keyboard', async ({ designer }) => {
  await designer.row('root').focus()
  await designer.page.keyboard.press('ArrowDown')

  await expect(designer.row('heading')).toHaveAttribute('aria-selected', 'true')
  await expect(designer.page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue(
    'heading',
  )
})

test('Alt with the arrows reorders a component', async ({ designer }) => {
  const before = await designer.rootChildren()
  await designer.row('submit').focus()

  await designer.page.keyboard.press('Alt+ArrowUp')

  await expect
    .poll(async () => (await designer.rootChildren()).indexOf('submit'))
    .toBe(before.indexOf('submit') - 1)
})

test('a row clicked in the tree moves with Alt and an arrow, as the hint above it says', async ({
  designer,
}) => {
  const before = await designer.rootChildren()
  await designer.row('submit').click()

  await designer.page.keyboard.press('Alt+ArrowUp')

  await expect
    .poll(async () => (await designer.rootChildren()).indexOf('submit'))
    .toBe(before.indexOf('submit') - 1)
})

test('Alt with the arrows moves a component in and out of a container', async ({ designer }) => {
  await designer.row('email').focus()
  // `name` sits directly above `email` and takes children.
  await designer.page.keyboard.press('Alt+ArrowRight')

  await expect.poll(() => designer.childrenOf('name')).toEqual(['firstName', 'lastName', 'email'])
  expect(await designer.rootChildren()).not.toContain('email')

  await designer.row('email').focus()
  await designer.page.keyboard.press('Alt+ArrowLeft')

  await expect.poll(() => designer.childrenOf('name')).toEqual(['firstName', 'lastName'])
  expect(await designer.rootChildren()).toContain('email')
})

test('BUILD-TREE-18: the move buttons stay in view and never cover the row that has focus', async ({
  designer,
}) => {
  const { page } = designer
  await page.setViewportSize({ width: 1280, height: 420 })
  const moves = page.getByRole('group', { name: 'Move the selected component' })
  const panel = page.locator('aside.fs-panel--left [role="tabpanel"]')
  const rows = await page.getByRole('treeitem').count()
  const overflow = await panel.evaluate((pane) => pane.scrollHeight - pane.clientHeight)
  expect(overflow, 'the tree is taller than its pane').toBeGreaterThan(100)

  for (const width of ['288px', '240px']) {
    await expect(page.locator('aside.fs-panel--left')).toHaveCSS('width', width)
    await designer.row('root').click()
    for (let row = 1; row < rows; row += 1) {
      await page.keyboard.press('ArrowDown')
      const focused = await stableBox(page.locator('.fs-tree__row:focus'))
      const bar = await stableBox(moves)
      const pane = await stableBox(panel)
      const at = 'row ' + String(row) + ' at ' + width
      expect(focused.y + focused.height, at).toBeLessThanOrEqual(bar.y)
      expect(bar.y + bar.height, at).toBeLessThanOrEqual(pane.y + pane.height)
    }
    const narrower = page.getByRole('button', { name: 'Make Components and structure narrower' })
    await narrower.click({ force: true })
    await narrower.click({ force: true })
  }
})

test('BUILD-TREE-18: a move button keeps the shortcuts working after Delete takes its component', async ({
  designer,
}) => {
  const { page } = designer
  await designer.select('email')
  const moves = page.getByRole('group', { name: 'Move the selected component' })
  // By key: a click gives a button no focus in WebKit.
  await moves.getByRole('button', { name: 'Move up email' }).press('Enter')
  await page.keyboard.press('Delete')
  await expect(designer.row('email')).toHaveCount(0)
  await expect(moves.getByRole('button', { name: 'Move up' })).toBeFocused()

  await page.keyboard.press('Control+z')
  await expect(designer.row('email')).toHaveCount(1)
})

test('a move that cannot happen is announced rather than ignored', async ({ designer }) => {
  const before = await designer.rootChildren()
  await designer.row('heading').focus()

  // Already first among its siblings.
  await designer.page.keyboard.press('Alt+ArrowUp')

  await expect(designer.page.locator('[aria-live="polite"]')).toContainText(/cannot move/)
  await expect.poll(() => designer.rootChildren()).toEqual(before)
})

test('Delete removes once, and one undo brings it back', async ({ designer }) => {
  await designer.row('website').focus()
  await designer.page.keyboard.press('Delete')

  await expect.poll(() => designer.rootChildren()).not.toContain('website')
  await expect(designer.page.locator('[aria-live="polite"]')).toContainText(/website removed/)

  await designer.undo()

  await expect.poll(() => designer.rootChildren()).toContain('website')
})

test("a row's Remove button hands focus to the next row", async ({ designer }) => {
  const before = await designer.rootChildren()
  const next = before[before.indexOf('website') + 1]
  if (!next) throw new Error('website is the last component')

  await designer.row('website').getByRole('button', { name: 'Remove website' }).click()

  await expect.poll(() => designer.rootChildren()).not.toContain('website')
  await expect(designer.row(next)).toBeFocused()
})

test('A11Y-KBD-17: removing rules from the keyboard keeps focus in the list, Reset in its field and the last Undo where it is', async ({
  designer,
}) => {
  const panel = designer.page.getByRole('complementary', { name: 'Component properties' })
  const button = (name: string): Locator => panel.getByRole('button', { name, exact: true })
  await designer.select('email')
  await designer.openTab('Rules')

  await button('Remove Required').focus()
  await designer.page.keyboard.press('Enter')
  await expect(button('Remove Required')).toHaveCount(0)
  await expect(button('Remove Email')).toBeFocused()

  await designer.page.keyboard.press('Enter')
  await expect(button('Remove Email')).toHaveCount(0)
  await expect(panel.getByLabel('Add a rule')).toBeFocused()

  await designer.openTab('Properties')
  await button('Reset Label').focus()
  await designer.page.keyboard.press('Enter')
  await expect(button('Reset Label')).toHaveCount(0)
  await expect(panel.getByRole('textbox', { name: 'Label', exact: true })).toBeFocused()

  const undo = designer.page.getByRole('button', { name: 'Undo', exact: true })
  await undo.focus()
  for (let press = 0; press < 3; press += 1) await designer.page.keyboard.press('Enter')
  await expect(undo).toBeDisabled()
  await expect(undo).toBeFocused()
})

test('the inspector tabs are reachable and navigable by keyboard', async ({ designer }) => {
  await designer.page.getByRole('tab', { name: 'Properties' }).focus()

  await designer.page.keyboard.press('ArrowRight')
  await expect(designer.page.getByRole('tab', { name: 'Style' })).toBeFocused()
  await expect(designer.page.getByRole('tab', { name: 'Style' })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  // End lands on the last tab.
  await designer.page.keyboard.press('End')
  await expect(designer.page.getByRole('tab', { name: 'Rules' })).toBeFocused()
})

test('the left pane tabs are reachable and navigable by keyboard', async ({ designer }) => {
  await designer.page.getByRole('tab', { name: 'Components' }).focus()

  await designer.page.keyboard.press('ArrowRight')
  await expect(designer.page.getByRole('tab', { name: 'Tree' })).toBeFocused()

  await designer.page.keyboard.press('End')
  await expect(designer.page.getByRole('tab', { name: 'Settings' })).toBeFocused()

  // Wraps, like the inspector's, because it is the same component.
  await designer.page.keyboard.press('ArrowRight')
  await expect(designer.page.getByRole('tab', { name: 'Components' })).toBeFocused()
})

test('LOC-DIR-08: the arrow keys follow the tabs in a right-to-left designer', async ({
  designer,
}) => {
  await designer.page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  const properties = designer.page.getByRole('tab', { name: 'Properties' })
  const style = designer.page.getByRole('tab', { name: 'Style' })
  const [first, second] = [await stableBox(properties), await stableBox(style)]
  expect(second.x, 'the next tab is not on the left').toBeLessThan(first.x)

  await properties.focus()
  await designer.page.keyboard.press('ArrowLeft')
  await expect(style).toBeFocused()
  await expect(style).toHaveAttribute('aria-selected', 'true')

  await designer.page.keyboard.press('ArrowRight')
  await expect(properties).toBeFocused()
})

test('the JSON dialog traps focus and closes on Escape', async ({ designer }) => {
  await designer.page.getByRole('button', { name: 'JSON' }).click()

  const dialog = designer.page.locator('dialog.fs-dialog')
  await expect(dialog).toBeVisible()
  // A native modal dialog, so the browser owns the trap rather than our code.
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(true)
  expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)

  await designer.page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('WORK-SHELL-11: the shortcuts do nothing while the JSON or Form data dialog is open', async ({
  designer,
}) => {
  const { page } = designer
  const rows = page.locator('[data-fs-tree-row]')
  const shown = (): Promise<(string | null)[]> =>
    rows.evaluateAll((all) => all.map((row) => row.getAttribute('data-fs-tree-row')))
  const count = await rows.count()
  await designer.row('website').focus()
  await page.keyboard.press('Control+d')
  await expect(rows).toHaveCount(count + 1)
  const before = await shown()

  await page.getByRole('button', { name: 'JSON' }).click()
  const json = page.getByRole('dialog', { name: 'Form JSON', exact: true })
  // A button, because in a text box these keys edit the text.
  await json.getByRole('button', { name: 'Close' }).focus()
  // One at a time: an undo would hide what a removal did.
  for (const key of ['Delete', 'Control+z']) {
    await page.keyboard.press(key)
    expect(await shown(), key).toEqual(before)
  }
  await page.keyboard.press('Escape')
  await expect(json).toBeHidden()
  await expect(page.locator('[data-fs-tree-row][aria-selected="true"]')).toHaveCount(1)

  await page.getByRole('button', { name: 'Preview' }).click()
  await page.getByRole('button', { name: 'Form data JSON' }).click()
  const data = page.getByRole('dialog', { name: 'Form data', exact: true })
  await data.getByRole('button', { name: 'Close' }).focus()
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Escape')
  await expect(data).toBeHidden()
  await page.getByRole('button', { name: 'Back to editing' }).click()
  await expect(rows).toHaveCount(before.length)
  expect(await shown()).toEqual(before)
})

test('A11Y-KBD-11: Control+D duplicates a component beside itself and focuses the copy', async ({
  designer,
}) => {
  const before = await designer.rootChildren()
  await designer.row('website').focus()
  await designer.page.keyboard.press('Control+d')
  await expect.poll(() => designer.rootChildren()).toHaveLength(before.length + 1)

  const children = await designer.rootChildren()
  const original = children.indexOf('website')
  expect(original).toBe(before.indexOf('website'))
  expect(children[original + 1]).toMatch(/^website\d$/)

  await expect(designer.page.locator('[aria-live="polite"]')).toContainText(/website duplicated as/)
  await expect(designer.row(children[original + 1]!)).toBeFocused()
})

test('Control+D refuses the root rather than nesting a screen in itself', async ({ designer }) => {
  const before = await designer.rootChildren()
  await designer.row('root').focus()
  await designer.page.keyboard.press('Control+d')

  await expect(designer.page.locator('[aria-live="polite"]')).toContainText(/root cannot be/i)
  await expect.poll(() => designer.rootChildren()).toEqual(before)
})

/*
 * The next three select by clicking the canvas, never `.focus()`, and start with focus outside the
 * shell: the harness leaves focus inside it, where shortcuts work even if the click moved nothing.
 */
async function focusOutsideTheShell(designer: { page: Page }): Promise<void> {
  await designer.page.locator('body').click({ position: { x: 2, y: 2 } })
  await expect(
    designer.page.evaluate(() => document.activeElement?.closest('.fs-shell') !== null),
  ).resolves.toBe(false)
}
test('Delete removes a component selected by clicking a field on the canvas', async ({
  designer,
}) => {
  await focusOutsideTheShell(designer)

  const before = await designer.rootChildren()
  expect(before).toContain('email')

  await designer.node('email').locator('input').click()
  await expect(designer.page.locator('.fs-selection--active')).toBeVisible()

  await designer.page.keyboard.press('Delete')

  await expect.poll(() => designer.rootChildren()).not.toContain('email')
})

test('Control+Z undoes after a click on the canvas', async ({ designer }) => {
  await focusOutsideTheShell(designer)

  const before = await designer.rootChildren()

  await designer.node('email').locator('input').click()
  await designer.page.keyboard.press('Delete')
  await expect.poll(() => designer.rootChildren()).not.toContain('email')

  await designer.page.keyboard.press('Control+z')

  await expect.poll(() => designer.rootChildren()).toEqual(before)
})

test('Escape clears a selection made by clicking a field on the canvas', async ({ designer }) => {
  await focusOutsideTheShell(designer)

  await designer.node('email').locator('input').click()
  await expect(designer.page.locator('.fs-selection--active')).toBeVisible()

  await designer.page.keyboard.press('Escape')

  await expect(designer.page.locator('.fs-selection--active')).toHaveCount(0)
})

test('A11Y-KBD-02: Tab and Shift+Tab go into, through and out of the designer and its canvas components', async ({
  designer,
}) => {
  const { page } = designer
  const place = (): Promise<string> =>
    page.evaluate(() => {
      const at = document.activeElement
      if (!at?.closest('.fs-shell')) return 'page'
      return at.closest('[data-fs-key]') ? 'component' : 'designer'
    })
  /** The places focus passes through, until it is back outside the designer. */
  const walk = async (key: string): Promise<string[]> => {
    const places = [await place()]
    for (let presses = 0; presses < 300; presses++) {
      await page.keyboard.press(key)
      const now = await place()
      if (now !== places.at(-1)) places.push(now)
      if (now === 'page' && places.length > 1) return places
    }
    throw new Error('Focus never left the designer: ' + places.join(', '))
  }

  // From the document, as after clicking into the page.
  await page.locator('body').click({ position: { x: 2, y: 2 } })
  expect(await walk('Tab')).toEqual(['page', 'designer', 'component', 'designer', 'page'])
  // From a control after the designer: engines differ on where focus goes back in from the browser.
  await page.evaluate(() => {
    const after = document.createElement('button')
    document.body.append(after)
    after.focus()
  })
  expect(await walk('Shift+Tab')).toEqual(['page', 'designer', 'component', 'designer', 'page'])
})

test('Tab walks the shell from the top, and the shell itself is not a stop', async ({
  designer,
}) => {
  // From the document, as after clicking into the page.
  await designer.page.locator('body').click({ position: { x: 2, y: 2 } })

  const stops: { tag: string; inShell: boolean; isShell: boolean; label: string }[] = []
  for (let i = 0; i < 12; i += 1) {
    await designer.page.keyboard.press('Tab')
    stops.push(
      await designer.page.evaluate(() => {
        const active = document.activeElement
        if (!active) return { tag: 'nothing', inShell: false, isShell: false, label: '' }
        return {
          tag: active.tagName.toLowerCase(),
          inShell: active.closest('.fs-shell') !== null,
          isShell: active.classList.contains('fs-shell'),
          label: (active.getAttribute('aria-label') ?? active.textContent ?? '')
            .trim()
            .slice(0, 24),
        }
      }),
    )
  }

  // A shell that swallowed Tab would leave focus on `body`.
  expect(stops.filter((stop) => stop.tag === 'body' || stop.tag === 'nothing')).toEqual([])

  expect(stops.filter((stop) => stop.isShell)).toEqual([])

  // The playground's own controls come first, so only stops inside the shell count.
  const first = stops.findIndex((stop) => stop.inShell)
  expect(first, 'Tab never reached the designer').toBeGreaterThanOrEqual(0)
  expect(stops[first]?.tag).toBe('button')
})

test('WORK-SHELL-02: the shortcuts work after a click on a component and on empty canvas space', async ({
  designer,
}) => {
  await focusOutsideTheShell(designer)
  const before = await designer.rootChildren()

  await designer.node('email').locator('input').click()
  await designer.page.keyboard.press('Delete')
  await expect.poll(() => designer.rootChildren()).not.toContain('email')

  await focusOutsideTheShell(designer)
  const surface = designer.page.locator('.fs-canvas__surface')
  // The gap beside the form, where no component is under the pointer.
  const position = { x: 6, y: 6 }
  expect(
    await surface.evaluate((element, { x, y }) => {
      const { left, top } = element.getBoundingClientRect()
      return document.elementFromPoint(left + x, top + y) === element
    }, position),
  ).toBe(true)
  await surface.click({ position })
  await designer.page.keyboard.press('Control+z')
  await expect.poll(() => designer.rootChildren()).toEqual(before)
})
