// Computed outlines and Tab order need a browser.

import type { Page } from '@playwright/test'

import { expect, test } from './harness.js'

/** What Tab reached, and why its focus ring cannot be seen, if it cannot. */
interface Stop {
  id: string
  label: string
  flaw: string
}

const MOST_STOPS = 150

/**
 * Tabs from `start` until focus leaves the designer or comes back to a control already seen, and
 * returns every designer control on the way. The form on the canvas is its kit's to style.
 */
async function sweep(page: Page): Promise<Stop[]> {
  const stops: Stop[] = []
  for (let i = 0; i < MOST_STOPS; i += 1) {
    await page.keyboard.press('Tab')
    const stop = await page.evaluate((index): Stop | 'outside' | 'form' | 'seen' => {
      const active = document.activeElement
      const shell = document.querySelector('.fs-shell')
      if (!active || !shell?.contains(active) || active === shell) return 'outside'
      if (active.closest('.fs-canvas__frame')) return 'form'
      if (active.hasAttribute('data-test-stop')) return 'seen'
      active.setAttribute('data-test-stop', String(index))

      // A visually hidden control's own ring is clipped away, so its label has to draw one.
      const hidden = active.classList.contains('fs-visually-hidden')
      const drawn = hidden ? active.closest('label') : active
      const probe = document.createElement('i')
      probe.style.color = 'var(--fs-primary)'
      shell.append(probe)
      const ring = getComputedStyle(probe).color
      probe.remove()

      const label =
        active.getAttribute('aria-label') ??
        (active as HTMLInputElement).labels?.[0]?.textContent ??
        active.textContent ??
        ''
      const style = drawn && getComputedStyle(drawn)
      const flaw = !style
        ? 'hidden, with no label to draw a ring on'
        : style.outlineStyle !== 'solid' || parseFloat(style.outlineWidth) < 2
          ? `outline is ${style.outlineWidth} ${style.outlineStyle}`
          : style.outlineColor !== ring
            ? `outline is ${style.outlineColor}, not ${ring}`
            : ''
      return { id: String(index), label: label.trim().slice(0, 40), flaw }
    }, i)
    if (stop === 'form') continue
    if (stop === 'outside' && stops.length === 0) continue
    if (stop === 'outside' || stop === 'seen') return stops
    stops.push(stop)
  }
  throw new Error('Tab never left the designer in ' + String(MOST_STOPS) + ' presses.')
}

const labels = (stops: Stop[]): string[] => stops.map((stop) => stop.label)
const flaws = (stops: Stop[]): Stop[] => stops.filter((stop) => stop.flaw !== '')

test('A11Y-VIS-05: every control Tab reaches in the wide designer draws the focus ring', async ({
  designer,
}) => {
  const { page } = designer
  await designer.select('email')
  await page.locator('body').click({ position: { x: 2, y: 2 } })

  const stops = await sweep(page)

  expect(labels(stops)).toEqual(
    expect.arrayContaining(['JSON', 'Preview', 'Resize Components and structure', 'Properties']),
  )
  expect(flaws(stops)).toEqual([])
})

test('A11Y-VIS-05: every control Tab reaches in the JSON dialog draws the focus ring', async ({
  designer,
}) => {
  const { page } = designer
  await page.getByRole('button', { name: 'JSON', exact: true }).click()

  const stops = await sweep(page)

  expect(labels(stops)).toEqual(expect.arrayContaining(['Apply', 'Import file', 'Revert']))
  expect(flaws(stops)).toEqual([])
})

test('A11Y-VIS-05: the phone layout’s pane buttons and drawers draw the focus ring', async ({
  designer,
}) => {
  const { page } = designer
  await page.setViewportSize({ width: 390, height: 844 })
  const open = page.getByRole('button', { name: 'Components and structure', exact: true })
  await expect(open).toBeVisible()
  await page.locator('body').click({ position: { x: 2, y: 2 } })

  const shell = await sweep(page)

  expect(labels(shell)).toEqual(
    expect.arrayContaining(['Components and structure', 'Component properties']),
  )
  expect(flaws(shell)).toEqual([])

  await open.click()
  const drawer = await sweep(page)
  expect(labels(drawer)).toEqual(expect.arrayContaining(['Components', 'Search components']))
  expect(flaws(drawer)).toEqual([])
})

test('A11Y-VIS-05: the phone Preview’s row and its drawer draw the focus ring', async ({
  designer,
}) => {
  const { page } = designer
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await page.locator('body').click({ position: { x: 2, y: 2 } })

  const row = await sweep(page)

  // Firefox also stops at the canvas, which scrolls.
  expect(labels(row)).toEqual(expect.arrayContaining(['Back to editing', 'More']))
  expect(flaws(row)).toEqual([])

  await page.getByRole('button', { name: 'More', exact: true }).click()
  const drawer = await sweep(page)
  expect(labels(drawer)).toEqual(expect.arrayContaining(['Validate', 'JSON', 'Mobile']))
  expect(flaws(drawer)).toEqual([])
})

test('A11Y-VIS-05: Preview’s bar and data views draw the focus ring', async ({ designer }) => {
  const { page } = designer
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await page.getByRole('button', { name: 'Diagnostics' }).click()
  await page.locator('body').click({ position: { x: 2, y: 2 } })

  const stops = await sweep(page)

  expect(labels(stops)).toEqual(expect.arrayContaining(['Validate', 'Data', 'Errors']))
  expect(flaws(stops)).toEqual([])
})
