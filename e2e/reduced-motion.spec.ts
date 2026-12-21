import type { Page } from '@playwright/test'

import { createDocument, prop } from '../packages/core/src/index.js'
import { expect, previewForm, test } from './harness.js'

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

const running = (page: Page, key: string): Promise<number> =>
  page
    .locator(`[data-fs-key="${key}"]`)
    .evaluate((element) => element.getAnimations({ subtree: true }).length)

for (const kit of ['html', 'mui']) {
  test(`A11Y-VIS-09: ${kit} stops an indeterminate Progress under reduced motion`, async ({
    page,
  }) => {
    await previewForm(page, kit, form)
    for (const [key, name] of [
      ['linear', 'Linear'],
      ['circular', 'Circular'],
    ] as const) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect.poll(() => running(page, key)).toBeGreaterThan(0)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(() => running(page, key)).toBe(0)
      // Still no value a screen reader could take for progress.
      const bar = page.getByRole('progressbar', { name })
      await expect(bar).toBeVisible()
      await expect(bar).not.toHaveAttribute('aria-valuenow')
    }
  })
}

test('html moves its Switch at once under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await previewForm(page, 'html', form)
  const track = page.locator('[data-fs-key="news"] .fsh-switch__track')
  await expect(track).toHaveCSS('transition-property', 'none')
  expect(
    await track.evaluate((element) => getComputedStyle(element, '::after').transitionProperty),
  ).toBe('none')
})
