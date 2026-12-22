// A narrowed canvas frame can break positional arithmetic that only a browser measures.

import type { Page } from '@playwright/test'
import { dragOnto, expect, test } from './harness.js'

const frame = '.fs-canvas__frame'

test('desktop is the default and constrains nothing', async ({ designer }) => {
  const box = designer.page.locator(frame)
  await expect(box).toHaveAttribute('data-fs-viewport', 'desktop')

  // The measured width as well as the inline style: a class could constrain the frame too.
  expect((await box.evaluate((el) => el.style.width)) || '').toBe('')

  const frameBox = await box.boundingBox()
  if (!frameBox) throw new Error('nothing to measure')
  // `clientWidth` leaves out a scrollbar, so this is all the room the frame has.
  const room = await designer.page.locator('.fs-canvas__surface').evaluate((element) => {
    const style = getComputedStyle(element)
    return element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  })
  expect(Math.abs(frameBox.width - room)).toBeLessThanOrEqual(1)

  const pressed = designer.page.getByRole('button', { name: 'Desktop' })
  await expect(pressed).toHaveAttribute('aria-pressed', 'true')
})

test('tablet and mobile narrow the frame to their own widths', async ({ designer }) => {
  const box = designer.page.locator(frame)

  await designer.page.getByRole('button', { name: 'Tablet' }).click()
  await expect(box).toHaveAttribute('data-fs-viewport', 'tablet')
  expect(Math.round((await box.boundingBox())?.width ?? 0)).toBe(768)

  await designer.page.getByRole('button', { name: 'Mobile' }).click()
  await expect(box).toHaveAttribute('data-fs-viewport', 'mobile')
  expect(Math.round((await box.boundingBox())?.width ?? 0)).toBe(390)
})

interface ViewportRow {
  endGap: number
  sharing: (string | null)[]
  tops: number
  heights: number[]
}

async function viewportRow(page: Page, width: number): Promise<ViewportRow> {
  await page.setViewportSize({ width, height: 844 })
  const group = page.getByRole('group', { name: 'Viewport' })
  await expect(group.getByRole('button')).toHaveCount(4)

  return group.evaluate((own) => {
    const parent = own.parentElement
    if (!parent) throw new Error('the viewport switch has no parent')
    const box = own.getBoundingClientRect()
    const buttons = [...own.querySelectorAll('button')].map((one) => one.getBoundingClientRect())
    return {
      endGap:
        parent.getBoundingClientRect().right -
        parseFloat(getComputedStyle(parent).paddingRight) -
        box.right,
      sharing: [...parent.children]
        .filter((child) => child !== own)
        .filter((child) => {
          const other = child.getBoundingClientRect()
          return other.height > 0 && other.bottom > box.top && other.top < box.bottom
        })
        .map((child) => child.textContent),
      tops: new Set(buttons.map((one) => Math.round(one.top))).size,
      heights: buttons.map((one) => one.height),
    }
  })
}

test('on a phone the viewport switch fills the rest of its toolbar row, with buttons tall enough to tap', async ({
  designer,
}) => {
  const row = await viewportRow(designer.page, 390)
  expect(Math.abs(row.endGap)).toBeLessThanOrEqual(1)
  expect(row.tops).toBe(1)
  for (const height of row.heights) expect(height).toBeGreaterThanOrEqual(40)
})

test('on a wide toolbar the viewport switch stays compact beside the other controls', async ({
  designer,
}) => {
  const row = await viewportRow(designer.page, 1280)
  expect(row.sharing.length, 'controls on the viewport row').toBeGreaterThan(0)
  for (const height of row.heights) expect(height).toBeLessThan(40)
})

test('only one viewport is pressed at a time', async ({ designer }) => {
  await designer.page.getByRole('button', { name: 'Mobile' }).click()

  const group = designer.page.getByRole('group', { name: 'Viewport' })
  const pressed = group.locator('[aria-pressed="true"]')
  await expect(pressed).toHaveCount(1)
  await expect(pressed).toHaveAccessibleName('Mobile')
})

test('selection still lands on the right component at mobile width', async ({ designer }) => {
  await designer.page.getByRole('button', { name: 'Mobile' }).click()
  await designer.node('email').click()

  await expect(designer.page.locator('.fs-selection--active')).toBeVisible()
  await expect(designer.page.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue(
    'email',
  )
})

test('the selection frame is drawn over the component, not beside it', async ({ designer }) => {
  await designer.page.getByRole('button', { name: 'Mobile' }).click()
  await designer.node('email').click()

  const node = await designer.node('email').boundingBox()
  const frameBox = await designer.page.locator('.fs-selection--active').boundingBox()
  if (!node || !frameBox) throw new Error('nothing to measure')

  // The overlay measures against the surface, so a wrapper between them would offset it.
  expect(Math.abs(frameBox.x - node.x)).toBeLessThan(4)
  expect(Math.abs(frameBox.y - node.y)).toBeLessThan(4)
})

test('a move still lands where the bar showed at mobile width', async ({ designer }) => {
  await designer.page.setViewportSize({ width: 1280, height: 1400 })
  await designer.page.getByRole('button', { name: 'Mobile' }).click()

  const before = await designer.rootChildren()
  await dragOnto(designer.page, designer.node('heading'), designer.node('submit'), 'bottom')

  await expect
    .poll(() => designer.rootChildren())
    .toEqual([...before.filter((key) => key !== 'heading'), 'heading'])
})

test('a move at mobile width lands at the pointer rather than at the end', async ({ designer }) => {
  // The test above also passes if drops ignore the pointer and append.
  await designer.page.setViewportSize({ width: 1280, height: 1400 })
  await designer.page.getByRole('button', { name: 'Mobile' }).click()

  const before = await designer.rootChildren()
  expect(before[before.length - 1]).toBe('submit')

  await dragOnto(designer.page, designer.node('submit'), designer.node('email'), 'top')

  const moved = before.filter((key) => key !== 'submit')
  moved.splice(moved.indexOf('email'), 0, 'submit')
  await expect.poll(() => designer.rootChildren()).toEqual(moved)
})

test('PREV-VIEW-04: a canvas narrower than the simulated width scrolls, and the form keeps its width', async ({
  designer,
}) => {
  const { page } = designer
  const box = page.locator(frame)
  const surface = page.locator('.fs-canvas__surface')
  // A phone window, where the panels are drawers and the canvas is as wide as the window.
  await page.setViewportSize({ width: 360, height: 800 })

  for (const [name, width] of [
    ['Tablet', 768],
    ['Mobile', 390],
    ['Fixed size', 816],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    const room = await surface.evaluate((element) => element.clientWidth)
    expect(room, 'the canvas is narrower').toBeLessThan(width)
    // A transform would show in the first and not in the second.
    expect(Math.round((await box.boundingBox())!.width), name).toBe(width)
    expect(await box.evaluate((element) => (element as HTMLElement).offsetWidth), name).toBe(width)

    await surface.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    const right = await box.evaluate((element) => element.getBoundingClientRect().right)
    const edge = await surface.evaluate((element) => {
      const own = element.getBoundingClientRect()
      return own.left + element.clientLeft + element.clientWidth
    })
    expect(right, `${name}: its far edge can be scrolled into view`).toBeLessThanOrEqual(edge + 1)
    expect(await surface.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
    await surface.evaluate((element) => {
      element.scrollLeft = 0
    })
  }
})

test('PREV-VIEW-06: Preview opens at the simulated size chosen while editing', async ({
  designer,
}) => {
  const { page } = designer
  const preview = page.getByRole('button', { name: 'Preview', exact: true })

  for (const [name, width, height] of [
    ['Mobile', 390, undefined],
    ['Tablet', 768, undefined],
    ['Fixed size', 816, 1056],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await preview.click()
    await expect(page.locator('.fs-canvas__surface')).toHaveClass(/is-preview/)
    const drawn = (await page.locator(frame).boundingBox())!
    expect(Math.round(drawn.width), name).toBe(width)
    if (height !== undefined) {
      expect(Math.round(drawn.height), name).toBeGreaterThanOrEqual(height)
      const outline = (await page.locator('.fs-canvas__page-guide').boundingBox())!
      expect(Math.round(outline.height), name).toBe(height)
    }
    await page.getByRole('button', { name: 'Back to editing' }).click()
  }
})
