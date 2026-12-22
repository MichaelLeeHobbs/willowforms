/*
 * A hidden component stays authorable on the canvas. Needs a browser: drop targeting measures
 * real rectangles, and jsdom gives every element a zero one.
 */

import type { Page } from '@playwright/test'

import { dragFrom, expect, stableBox, test } from './harness.js'

const hide = async (designer: { page: Page }): Promise<void> => {
  await designer.page.getByLabel('Show when').selectOption('never')
}

test('a hidden container stays on the canvas and says it is hidden', async ({ designer }) => {
  await designer.select('name')
  await designer.openTab('Properties')
  await hide(designer)

  await expect(designer.node('name')).toBeVisible()
  await expect(designer.node('name')).toHaveAttribute('data-fs-hidden', 'true')
  await expect(designer.page.locator('.fs-selection__label')).toContainText('Hidden in preview')
  // Its children come with it, or a conditional container is still a hole.
  await expect(designer.node('firstName')).toBeVisible()
})

test('a component that is shown carries no marker', async ({ designer }) => {
  // The count below proves the marker is emitted at all, so "not hidden" is not vacuous.
  await expect(designer.node('email')).not.toHaveAttribute('data-fs-hidden', 'true')

  await designer.select('name')
  await designer.openTab('Properties')
  await designer.page.getByLabel('Show when').selectOption('never')

  await expect(designer.page.locator('[data-fs-hidden="true"]')).not.toHaveCount(0)
  await expect(designer.node('email')).not.toHaveAttribute('data-fs-hidden', 'true')
})

test('BUILD-CANV-07: only the label of the selection says a component is hidden', async ({
  designer,
}) => {
  const { page } = designer
  // Selected elsewhere and with the pointer away, so no mark is drawn over the component.
  const drawn = async (): Promise<{ canvas: Buffer; row: string }> => {
    await designer.select('submit')
    await page.mouse.move(0, 0)
    await stableBox(designer.node('name'))
    return {
      canvas: await designer.node('name').screenshot({ animations: 'disabled' }),
      row: await designer.row('name').innerText(),
    }
  }
  const says = page.locator('.fs-shell').getByText(/hidden in preview/i)

  const before = await drawn()
  await designer.select('name')
  await expect(says).toHaveCount(0)
  await hide(designer)
  await expect(says).toHaveCount(1)
  await expect(page.locator('.fs-selection__label')).toContainText('Hidden in preview')

  const after = await drawn()
  await expect(designer.node('name')).toHaveAttribute('data-fs-hidden', 'true')
  await expect(says).toHaveCount(0)
  expect(after.row).toBe(before.row)
  expect(after.canvas.equals(before.canvas), 'the component looks different once hidden').toBe(true)
})

test('something can still be dropped into a hidden container', async ({ designer }) => {
  await designer.select('name')
  await designer.openTab('Properties')
  await hide(designer)

  await designer.openTab('Components')
  // `dragFrom` scrolls the palette entry into view. `boundingBox()` reports coordinates
  // for one below the fold as readily, and the press then lands outside the window.
  const target = await stableBox(designer.node('firstName'))
  const start = await dragFrom(
    designer.page.getByRole('button', { name: 'Text field', exact: true }),
  )

  await designer.page.mouse.move(start.x + 40, start.y + start.height / 2)
  await designer.page.mouse.down()
  await designer.page.mouse.move(start.x + 50, start.y + 12, { steps: 4 })
  // The right half of firstName, inside the `name` row.
  await designer.page.mouse.move(target.x + target.width - 4, target.y + target.height / 2, {
    steps: 12,
  })
  await designer.page.mouse.up()

  await expect.poll(() => designer.childrenOf('name')).toContain('textField')
})

test('preview still hides it, because that is what a user sees', async ({ designer }) => {
  await designer.select('name')
  await designer.openTab('Properties')
  await hide(designer)
  await expect(designer.node('name')).toBeVisible()

  await designer.page.getByRole('button', { name: 'Preview' }).click()

  await expect(designer.node('name')).toHaveCount(0)
  await expect(designer.node('email')).toBeVisible()
})
