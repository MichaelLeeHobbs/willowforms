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

test('mui does not pulse a focused control under reduced motion', async ({ page }) => {
  const controls = createDocument('Controls', 'controls')
  controls.root.children = [
    { key: 'send', type: 'Button', props: { text: prop('Send') } },
    {
      key: 'agree',
      type: 'Checkbox',
      props: { label: prop('Agree') },
      schema: { type: 'boolean', validations: [] },
    },
    ...form.root.children!.filter(({ type }) => type === 'Switch'),
    {
      key: 'size',
      type: 'RadioGroup',
      props: { label: prop('Size'), options: prop([{ label: 'Small', value: 's' }]) },
      schema: { type: 'string', validations: [] },
    },
  ]
  await previewForm(page, 'mui', controls)
  const looping = (key: string): Promise<number> =>
    page.locator(`[data-fs-key="${key}"]`).evaluate(
      (element) =>
        [element, ...element.querySelectorAll('*')].filter((each) => {
          const style = getComputedStyle(each)
          return style.animationName !== 'none' && style.animationIterationCount === 'infinite'
        }).length,
    )
  await page.getByRole('button', { name: 'Back to editing' }).focus()
  const reached: string[] = []
  for (let presses = 0; presses < 30 && reached.length < 4; presses++) {
    await page.keyboard.press('Tab')
    const key = await page.evaluate(
      () => document.activeElement?.closest<HTMLElement>('[data-fs-key]')?.dataset['fsKey'],
    )
    if (key === undefined || key === 'root') continue
    reached.push(key)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect.poll(() => looping(key), key + ' pulses').toBe(1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => looping(key), key + ' holds still').toBe(0)
  }
  expect(reached).toEqual(['send', 'agree', 'news', 'size'])
})
