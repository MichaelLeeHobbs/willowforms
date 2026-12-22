import type { Page } from '@playwright/test'

import { applyDocument, dragFrom, expect, longForm, stableBox, test } from './harness.js'

test('BUILD-DND-19: refreshes the drop indicator when the canvas scrolls beneath a stationary drag', async ({
  designer,
}) => {
  await applyDocument(designer.page, longForm(12))
  await designer.openTab('Components')
  const first = await stableBox(designer.node('field0'))
  const second = await stableBox(designer.node('field1'))
  const palette = await dragFrom(designer.page.getByRole('button', { name: 'Text', exact: true }))
  await designer.page.mouse.move(palette.x + 20, palette.y + 12)
  await designer.page.mouse.down()
  await designer.page.mouse.move(first.x + first.width / 2, first.y + 12, { steps: 12 })
  const indicator = designer.page.locator('.fs-drop--bar')
  await expect(indicator).toBeVisible()
  await designer.page.locator('.fs-canvas__surface').evaluate((surface, delta) => {
    surface.scrollTop += delta
  }, second.y - first.y)
  await expect
    .poll(async () => {
      const box = await indicator.boundingBox()
      const previous = await designer.node('field0').boundingBox()
      const next = await designer.node('field1').boundingBox()
      return box && previous && next
        ? Math.abs(box.y + box.height / 2 - (previous.y + previous.height + next.y) / 2)
        : Infinity
    })
    .toBeLessThan(2)
  await designer.page.mouse.up()
  await expect
    .poll(async () => (await designer.rootChildren()).slice(0, 3))
    .toEqual(['field0', 'text', 'field1'])
})

for (const [what, resize] of [
  [
    'the canvas alone',
    (page: Page) =>
      page.locator('.fs-canvas__surface').evaluate((surface: HTMLElement) => {
        surface.style.marginInlineEnd = '160px'
      }),
  ],
  ['the window', (page: Page) => page.setViewportSize({ width: 1060, height: 720 })],
] as const) {
  test(`BUILD-DND-19: refreshes the drop indicator when ${what} resizes beneath a stationary drag`, async ({
    designer,
  }) => {
    const { page } = designer
    await applyDocument(page, longForm(12))
    await designer.openTab('Components')
    const target = await stableBox(designer.node('field2'))
    const palette = await dragFrom(page.getByRole('button', { name: 'Text', exact: true }))
    await page.mouse.move(palette.x + 20, palette.y + 12)
    await page.mouse.down()
    await page.mouse.move(target.x + target.width / 3, target.y + 6, { steps: 12 })
    const indicator = page.locator('.fs-drop--bar')
    await expect(indicator).toBeVisible()
    // The bar spans the slot the field sits in, which can be wider than the field.
    const bar = await stableBox(indicator)
    const inset = target.x - bar.x

    await resize(page)

    const after = await stableBox(designer.node('field2'))
    expect(Math.abs(after.width - target.width) + Math.abs(after.x - target.x)).toBeGreaterThan(20)
    await expect
      .poll(async () => {
        const now = (await indicator.boundingBox())!
        return Math.max(
          Math.abs(after.x - now.x - inset),
          Math.abs(now.width - after.width - (bar.width - target.width)),
        )
      })
      .toBeLessThan(2)
    await page.mouse.up()
    await expect
      .poll(async () => (await designer.rootChildren()).slice(0, 4))
      .toEqual(['field0', 'field1', 'text', 'field2'])
  })
}

// Each release point is over a component that has scrolled out of sight beneath something else.
for (const [where, prepare, over] of [
  [
    'above a canvas scrolled down',
    (page: Page) =>
      page.locator('.fs-canvas__surface').evaluate((surface) => {
        surface.scrollTop = surface.scrollHeight
      }),
    '.fs-toolbar',
  ],
  [
    'beside a canvas wider than its pane',
    (page: Page) => page.getByRole('button', { name: 'Fixed size', exact: true }).click(),
    '.fs-panel--right',
  ],
] as const) {
  test(`BUILD-DND-16: a drag released ${where} changes nothing`, async ({ designer }) => {
    const { page } = designer
    await applyDocument(page, longForm(30))
    await designer.openTab('Components')
    await prepare(page)
    const away = await stableBox(page.locator(over))
    const canvas = await stableBox(page.locator('.fs-canvas__surface'))
    const point =
      over === '.fs-toolbar'
        ? { x: canvas.x + canvas.width / 2, y: away.y + away.height / 2 }
        : { x: away.x + 12, y: canvas.y + canvas.height / 2 }
    const covered = await page.locator('[data-fs-key="root"]').evaluate((root, { x, y }) => {
      const box = root.getBoundingClientRect()
      return x > box.left && x < box.right && y > box.top && y < box.bottom
    }, point)
    expect(covered, 'no part of the form lies beneath the release').toBe(true)

    const drag = async (name: string, to: { x: number; y: number }): Promise<void> => {
      const palette = await dragFrom(page.getByRole('button', { name, exact: true }))
      await page.mouse.move(palette.x + 20, palette.y + 12)
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps: 12 })
    }
    await drag('Text', point)
    await expect(page.locator('.fs-drag-label')).toBeVisible()
    await expect(page.locator('.fs-drop')).toHaveCount(0)
    await page.mouse.up()
    await expect(page.locator('.fs-drag-label')).toHaveCount(0)

    // A later, accepted drag, so the order is not read before a drop on release could be saved.
    const surface = await stableBox(page.locator('.fs-canvas__surface'))
    await drag('Checkbox', { x: surface.x + surface.width / 2, y: surface.y + surface.height / 2 })
    await expect(page.locator('.fs-drop--bar')).toBeVisible()
    await page.mouse.up()
    await expect.poll(() => designer.rootChildren()).toContain('checkbox')
    expect((await designer.rootChildren()).filter((key) => key !== 'checkbox')).toEqual(
      Array.from({ length: 30 }, (_, index) => `field${index}`),
    )
  })
}

test('BUILD-DND-18: one quick movement and an immediate release lands at the pointer', async ({
  designer,
}) => {
  const { page } = designer
  await designer.openTab('Components')
  const before = await designer.rootChildren()
  const target = await stableBox(designer.node('email'))
  const palette = await dragFrom(page.getByRole('button', { name: 'Checkbox', exact: true }))

  await page.mouse.move(palette.x + 20, palette.y + 12)
  await page.mouse.down()
  await page.mouse.move(target.x + 40, target.y + 3)
  await page.mouse.up()

  const added = [...before]
  added.splice(before.indexOf('email'), 0, 'checkbox')
  await expect.poll(() => designer.rootChildren()).toEqual(added)
})
