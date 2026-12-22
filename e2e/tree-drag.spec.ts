// Dragging onto and out of the structure tree. Needs real layout: the tree measures its rows.

import type { Locator } from '@playwright/test'

import {
  applyDocument,
  bringIntoView,
  dragFrom,
  dragOnto,
  dragOver,
  expect,
  longForm,
  stableBox,
  test,
} from './harness.js'

const TREE_ROW = '.fs-tree__row'
const TREE_DROP = '[class*="is-drop-"]'
const CANVAS_DROP = '.fs-drop'

/** The caps on a drop line's ends, which tell it from a border without its colour. */
const caps = (line: Locator, pseudos: string[]): Promise<{ width: number; drawn: boolean }[]> =>
  line.evaluate(
    (element, names) =>
      names.map((name) => {
        const style = getComputedStyle(element, name)
        return {
          width: parseFloat(style.width),
          drawn: style.content !== 'none' && style.backgroundColor !== 'rgba(0, 0, 0, 0)',
        }
      }),
    pseudos,
  )

test('A11Y-VIS-07: a drop line has caps wider than the line, in the tree and on the canvas', async ({
  designer,
}) => {
  const { page } = designer
  const cap = { width: 8, drawn: true }

  await dragOver(page, designer.row('submit'), designer.row('email'), 'top')
  const row = page.locator(TREE_ROW + '.is-drop-before')
  expect(await caps(row, ['::after'])).toEqual([cap])
  expect(await row.evaluate((element) => getComputedStyle(element, '::before').height)).toBe('2px')
  await page.keyboard.press('Escape')
  await page.mouse.up()

  await dragOver(page, designer.row('submit'), designer.node('email'), 'top')
  const bar = page.locator(CANVAS_DROP + '--bar')
  expect(await caps(bar, ['::before', '::after'])).toEqual([cap, cap])
  expect(Math.round((await stableBox(bar)).height)).toBe(2)
  await page.keyboard.press('Escape')
  await page.mouse.up()
})

test('a row dragged onto a container row moves inside it', async ({ designer }) => {
  expect(await designer.childrenOf('name')).toEqual(['firstName', 'lastName'])

  await dragOnto(designer.page, designer.row('website'), designer.row('name'), 'middle')

  await expect.poll(() => designer.childrenOf('name')).toEqual(['website', 'firstName', 'lastName'])
  expect(await designer.rootChildren()).not.toContain('website')
  await expect(designer.row('website')).toHaveAttribute('aria-level', '3')
})

test('a row dragged up lands above the row it was dropped over', async ({ designer }) => {
  const before = await designer.rootChildren()

  await dragOnto(designer.page, designer.row('submit'), designer.row('email'), 'top')

  const moved = before.filter((key) => key !== 'submit')
  moved.splice(moved.indexOf('email'), 0, 'submit')
  await expect.poll(() => designer.rootChildren()).toEqual(moved)
})

// Taking the row out first shifts every row below it up by one.
test('a row dragged down lands directly below the row it was dropped under', async ({
  designer,
}) => {
  const before = await designer.rootChildren()

  await dragOnto(designer.page, designer.row('heading'), designer.row('email'), 'bottom')

  const moved = before.filter((key) => key !== 'heading')
  moved.splice(moved.indexOf('email') + 1, 0, 'heading')
  await expect.poll(() => designer.rootChildren()).toEqual(moved)
})

test('a row dragged out of its container lands beside the row it was dropped under', async ({
  designer,
}) => {
  const before = await designer.rootChildren()

  await dragOnto(designer.page, designer.row('firstName'), designer.row('email'), 'bottom')

  await expect.poll(() => designer.childrenOf('name')).toEqual(['lastName'])
  const moved = [...before]
  moved.splice(moved.indexOf('email') + 1, 0, 'firstName')
  expect(await designer.rootChildren()).toEqual(moved)
})

test('the row under the pointer says where a drop would go, and Escape drops nothing', async ({
  designer,
}) => {
  const before = await designer.rootChildren()
  // Not the row below `email`, which a drop under `email` would leave where it is.
  await dragOver(designer.page, designer.row('subscribe'), designer.row('name'), 'middle')
  await expect(designer.page.locator(TREE_ROW + '.is-drop-inside')).toHaveAttribute(
    'data-fs-tree-row',
    'name',
  )

  const field = await stableBox(designer.row('email'))
  await designer.page.mouse.move(field.x + 40, field.y + 3, { steps: 6 })
  await expect(designer.page.locator(TREE_ROW + '.is-drop-before')).toHaveAttribute(
    'data-fs-tree-row',
    'email',
  )

  await designer.page.mouse.move(field.x + 40, field.y + field.height - 3, { steps: 6 })
  await expect(designer.page.locator(TREE_ROW + '.is-drop-after')).toHaveAttribute(
    'data-fs-tree-row',
    'email',
  )

  await designer.page.keyboard.press('Escape')
  await designer.page.mouse.up()

  await expect(designer.page.locator('[class*="is-drop-"]')).toHaveCount(0)
  // A later, accepted drag, so the order is not read before a drop on release could be saved.
  await dragOnto(designer.page, designer.row('submit'), designer.row('heading'), 'top')
  await expect
    .poll(() => designer.rootChildren())
    .toEqual(['submit', ...before.filter((key) => key !== 'submit')])
})

test('BUILD-DND-05: the row that says where a drop would go keeps up with a tree that scrolls', async ({
  designer,
}) => {
  const { page } = designer
  await applyDocument(page, longForm(40))
  await designer.openTab('Tree')
  const from = await dragFrom(designer.row('field0'))
  const over = await stableBox(designer.row('field6'))
  const below = await stableBox(designer.row('field9'))
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(over.x + 40, over.y + 3, { steps: 12 })
  const armed = page.locator(TREE_ROW + '.is-drop-before')
  await expect(armed).toHaveAttribute('data-fs-tree-row', 'field6')

  // The pointer stays where it is, and another row comes under it.
  await page.getByRole('tabpanel', { name: 'Tree' }).evaluate((panel, by) => {
    panel.scrollTop += by
  }, below.y - over.y)
  await expect.poll(async () => (await designer.row('field9').boundingBox())?.y).toBe(over.y)
  await expect(armed).toHaveAttribute('data-fs-tree-row', 'field9')
  await page.mouse.up()

  const keys = Array.from({ length: 40 }, (_, index) => `field${index}`)
  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...keys.slice(1, 9), 'field0', ...keys.slice(9)])
})

test('BUILD-DND-16: a row released above a tree that has scrolled changes nothing', async ({
  designer,
}) => {
  const { page } = designer
  await applyDocument(page, longForm(40))
  await designer.openTab('Tree')
  await page.getByRole('tabpanel', { name: 'Tree' }).evaluate((panel) => {
    panel.scrollTop = panel.scrollHeight
  })
  const tabs = await stableBox(page.getByRole('tab', { name: 'Tree' }))
  const list = await stableBox(page.getByRole('tree'))
  expect(list.y, 'no row has scrolled beneath the tabs').toBeLessThan(tabs.y)
  const from = await dragFrom(designer.row('field39'))
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(tabs.x + tabs.width / 2, tabs.y + tabs.height / 2, { steps: 12 })
  await expect(page.locator('.fs-drag-label')).toBeVisible()
  await expect(page.locator(TREE_DROP)).toHaveCount(0)
  await page.mouse.up()

  // A later, accepted drag, so the order is not read before a drop on release could be saved.
  await dragOnto(page, designer.row('field39'), designer.row('field37'), 'top')
  const keys = Array.from({ length: 40 }, (_, index) => `field${index}`)
  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...keys.slice(0, 37), 'field39', 'field37', 'field38'])
})

test('BUILD-DND-16: a row released over the move buttons of a long tree changes nothing', async ({
  designer,
}) => {
  const { page } = designer
  await applyDocument(page, longForm(40))
  await designer.openTab('Tree')
  const moves = await stableBox(page.getByRole('group', { name: 'Move the selected component' }))
  const list = await stableBox(page.getByRole('tree'))
  expect(list.y + list.height, 'no row lies beneath the buttons').toBeGreaterThan(
    moves.y + moves.height,
  )
  const from = await dragFrom(designer.row('field0'))
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(moves.x + moves.width / 2, moves.y + moves.height / 2, { steps: 12 })
  await expect(page.locator('.fs-drag-label')).toBeVisible()
  await expect(page.locator(TREE_DROP)).toHaveCount(0)
  await page.mouse.up()

  // A later, accepted drag, so the order is not read before a drop on release could be saved.
  await dragOnto(page, designer.row('field2'), designer.row('field1'), 'top')
  const keys = Array.from({ length: 40 }, (_, index) => `field${index}`)
  await expect
    .poll(() => designer.rootChildren())
    .toEqual(['field0', 'field2', 'field1', ...keys.slice(3)])
})

// Below 960px the tree is in a drawer, which lies over the canvas.
test('BUILD-DND-05: a row dragged in the drawer lands where the tree shows, not on the form beneath', async ({
  designer,
}) => {
  const { page } = designer
  await applyDocument(page, longForm(30))
  await page.setViewportSize({ width: 800, height: 720 })
  await page.getByRole('button', { name: 'Components and structure', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Components and structure', exact: true })
  await drawer.getByRole('tab', { name: 'Tree' }).click()

  const from = await dragFrom(designer.row('field0'))
  const over = await stableBox(designer.row('field6'))
  const form = await stableBox(designer.node('root'))
  // Far enough along the row to be over the form as well, which begins further in than the tree.
  const point = { x: over.x + over.width - 60, y: over.y + 3 }
  expect(point.x, 'the form is not beneath the drop').toBeGreaterThan(form.x)
  expect(point.y, 'the form is not beneath the drop').toBeGreaterThan(form.y)
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(point.x, point.y, { steps: 12 })
  await expect(page.locator(TREE_ROW + '.is-drop-before')).toHaveAttribute(
    'data-fs-tree-row',
    'field6',
  )
  await expect(page.locator(CANVAS_DROP)).toHaveCount(0)
  await page.mouse.up()

  const keys = Array.from({ length: 30 }, (_, index) => `field${index}`)
  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...keys.slice(1, 6), 'field0', ...keys.slice(6)])
})

test('a container is not dropped into its own child', async ({ designer }) => {
  const before = await designer.rootChildren()

  await dragOver(designer.page, designer.row('name'), designer.row('firstName'), 'bottom')
  await expect(designer.page.locator('.fs-drag-label')).toBeVisible()
  await expect(designer.page.locator('[class*="is-drop-"]')).toHaveCount(0)
  await designer.page.mouse.up()
  await expect(designer.page.locator('.fs-drag-label')).toHaveCount(0)

  await dragOnto(designer.page, designer.row('submit'), designer.row('heading'), 'top')
  await expect
    .poll(() => designer.rootChildren())
    .toEqual(['submit', ...before.filter((key) => key !== 'submit')])
  expect(await designer.childrenOf('name')).toEqual(['firstName', 'lastName'])
})

test('BUILD-DND-22: a component dragged from the canvas onto a container row moves inside it', async ({
  designer,
}) => {
  await dragOver(designer.page, designer.node('website'), designer.row('name'), 'middle')
  await expect(designer.page.locator(TREE_ROW + '.is-drop-inside')).toHaveAttribute(
    'data-fs-tree-row',
    'name',
  )
  await expect(designer.page.locator(CANVAS_DROP)).toHaveCount(0)
  await designer.page.mouse.up()

  await expect.poll(() => designer.childrenOf('name')).toEqual(['website', 'firstName', 'lastName'])
  expect(await designer.rootChildren()).not.toContain('website')
})

test('BUILD-DND-22: a component dragged from the canvas lands above the row it was dropped over', async ({
  designer,
}) => {
  const before = await designer.rootChildren()

  await dragOnto(designer.page, designer.node('submit'), designer.row('email'), 'top')

  const moved = before.filter((key) => key !== 'submit')
  moved.splice(moved.indexOf('email'), 0, 'submit')
  await expect.poll(() => designer.rootChildren()).toEqual(moved)
})

// The canvas scrolls apart from the tree, so bringing the target into view leaves the row in place.
test('BUILD-DND-02: a row dragged onto the canvas lands where the bar showed', async ({
  designer,
}) => {
  const before = await designer.rootChildren()
  await designer.node('submit').scrollIntoViewIfNeeded()
  await dragOver(designer.page, designer.row('heading'), designer.node('submit'), 'bottom')

  // Past the last child, the bar is centred on its bottom edge.
  const bar = await stableBox(designer.page.locator(CANVAS_DROP + '.fs-drop--bar'))
  const last = await stableBox(designer.node('submit'))
  expect(
    Math.abs(bar.y + bar.height / 2 - (last.y + last.height)),
    'the bar is not under submit',
  ).toBeLessThan(4)
  await expect(designer.page.locator(TREE_DROP)).toHaveCount(0)
  // A press on a row starts no text selection that the drag would then sweep across the page.
  expect(await designer.page.evaluate(() => String(getSelection()))).toBe('')
  await designer.page.mouse.up()

  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...before.filter((key) => key !== 'heading'), 'heading'])
})

// From another parent, so the canvas's slot is translated back into the root's real children.
test('BUILD-DND-02: a row dragged out of its container onto the canvas lands below the component it was dropped under', async ({
  designer,
}) => {
  const before = await designer.rootChildren()

  await dragOnto(designer.page, designer.row('firstName'), designer.node('email'), 'bottom')

  await expect.poll(() => designer.childrenOf('name')).toEqual(['lastName'])
  const moved = [...before]
  moved.splice(moved.indexOf('email') + 1, 0, 'firstName')
  expect(await designer.rootChildren()).toEqual(moved)
})

// Each first shows a drop armed, so an unchanged document is down to Escape and not to a miss.
for (const [direction, from, to, armed] of [
  ['from the canvas to the tree', 'node', 'row', TREE_ROW + '.is-drop-after'],
  ['from the tree to the canvas', 'row', 'node', CANVAS_DROP + '.fs-drop--bar'],
] as const) {
  test(`BUILD-DND-15: Escape abandons a drag ${direction}`, async ({ designer }) => {
    const before = await designer.rootChildren()
    await bringIntoView(designer[to]('submit'))
    await dragOver(designer.page, designer[from]('heading'), designer[to]('submit'), 'bottom')
    await expect(designer.page.locator(armed)).toBeVisible()
    if (to === 'row') {
      await expect(designer.page.locator(armed)).toHaveAttribute('data-fs-tree-row', 'submit')
    }

    await designer.page.keyboard.press('Escape')
    await designer.page.mouse.up()

    await expect(designer.page.locator('.fs-drag-label')).toHaveCount(0)
    // A later, accepted drag, so the order is not read before a drop on release could be saved.
    await dragOnto(designer.page, designer.row('submit'), designer.row('heading'), 'top')
    await expect
      .poll(() => designer.rootChildren())
      .toEqual(['submit', ...before.filter((key) => key !== 'submit')])
  })
}

// The keyboard route to what a drag from the canvas into a container row does.
test('A11Y-KBD-04: Tab enters the tree on a component picked on the canvas, and Alt with an arrow moves it from there', async ({
  designer,
  browserName,
}) => {
  await designer.node('email').click()
  await designer.page.getByRole('tab', { name: 'Tree' }).focus()
  await designer.page.keyboard.press('Tab')
  // Firefox stops on the pane first, as on any box that scrolls.
  if (browserName === 'firefox') {
    await expect(designer.page.getByRole('tabpanel', { name: 'Tree' })).toBeFocused()
    await designer.page.keyboard.press('Tab')
  }
  await expect(designer.row('email')).toBeFocused()

  await designer.page.keyboard.press('Alt+ArrowRight')

  await expect.poll(() => designer.childrenOf('name')).toEqual(['firstName', 'lastName', 'email'])
  expect(await designer.rootChildren()).not.toContain('email')
})
