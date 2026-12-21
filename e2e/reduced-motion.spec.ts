import type { Page } from '@playwright/test'

import { createDocument, prop } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test } from './harness.js'

const form = createDocument('Motion', 'motion')
form.root.children = [
  { key: 'linear', type: 'Progress', props: { label: prop('Linear') } },
  {
    key: 'circular',
    type: 'Progress',
    props: { label: prop('Circular'), variant: prop('circular') },
  },
  {
    key: 'news',
    type: 'Switch',
    props: { label: prop('News') },
    schema: { type: 'boolean', validations: [] },
  },
]

async function preview(page: Page, kit: string): Promise<void> {
  await page.addInitScript(
    ({ key, text, kitId }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', kitId)
    },
    { key: STORAGE_KEY, text: JSON.stringify(form), kitId: kit },
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
}

const running = (page: Page, key: string): Promise<number> =>
  page
    .locator(`[data-fs-key="${key}"]`)
    .evaluate((element) => element.getAnimations({ subtree: true }).length)

for (const kit of ['html']) {
  test(`A11Y-VIS-09: ${kit} stops an indeterminate Progress under reduced motion`, async ({
    page,
  }) => {
    await preview(page, kit)
    for (const [key, name] of [
      ['linear', 'Linear'],
      ['circular', 'Circular'],
    ] as const) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect.poll(() => running(page, key)).toBeGreaterThan(0)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(() => running(page, key)).toBe(0)
      // Still a bar with something in it, and still no value a screen reader could take for progress.
      const bar = page.getByRole('progressbar', { name })
      await expect(bar).toBeVisible()
      await expect(bar).not.toHaveAttribute('aria-valuenow')
    }
  })
}

test('html moves its Switch at once under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await preview(page, 'html')
  const track = page.locator('[data-fs-key="news"] .fsh-switch__track')
  await expect(track).toHaveCSS('transition-property', 'none')
  expect(
    await track.evaluate((element) => getComputedStyle(element, '::after').transitionProperty),
  ).toBe('none')
})
