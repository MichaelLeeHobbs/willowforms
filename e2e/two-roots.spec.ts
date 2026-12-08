// Whether one form's stylesheet reaches another form's elements, or one form's label focuses
// another form's input, needs a browser.

import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

const style = (target: Locator, property: 'backgroundColor' | 'color'): Promise<string> =>
  target.evaluate((element, name) => getComputedStyle(element)[name], property)

// React marks each element it has hydrated with an own property under this prefix.
const hydrated = (target: Locator): Promise<boolean> =>
  target.evaluate((element) => Object.keys(element).some((key) => key.startsWith('__reactFiber$')))

test('two server-rendered forms hydrated in separate roots keep their styling apart', async ({
  page,
}) => {
  /*
   * A scope the server and the browser disagree on fails hydration, and React then rebuilds the
   * tree with client ids, which are unique across roots: the styling checks alone would pass.
   * React reports the stylesheet's text as an uncaught error and an attribute on the console.
   */
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  // Without per-root id prefixes, so the two roots' `useId` values collide as the issue saw.
  await page.goto('/two-forms.html?ids=shared')

  const first = page.locator('#first-form')
  const second = page.locator('#second-form')
  const firstRoot = first.locator('[data-fs-key="root"]')
  const secondRoot = second.locator('[data-fs-key="root"]')
  const firstEmail = first.locator('[data-fs-key="email"]')
  const secondEmail = second.locator('[data-fs-key="email"]')
  await expect(firstEmail).toBeVisible()
  await expect(secondEmail).toBeVisible()
  // The server markup already passes every check below, so wait until React owns both trees.
  await expect.poll(() => hydrated(firstEmail)).toBe(true)
  await expect.poll(() => hydrated(secondEmail)).toBe(true)
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )

  // Controls: each form's own rule applies, so a missing stylesheet cannot pass the checks below.
  await expect.poll(() => style(firstRoot, 'backgroundColor')).toBe('rgb(1, 2, 3)')
  await expect.poll(() => style(secondEmail, 'color')).toBe('rgb(4, 5, 6)')

  expect(await firstRoot.getAttribute('data-fs-scope')).not.toBe(
    await secondRoot.getAttribute('data-fs-scope'),
  )
  expect(await style(secondRoot, 'backgroundColor'), 'the first form styled the second').not.toBe(
    'rgb(1, 2, 3)',
  )
  expect(await style(firstEmail, 'color'), 'the second form styled the first').not.toBe(
    'rgb(4, 5, 6)',
  )
  expect(errors, 'hydration found markup the server rendered differently').toEqual([])
})

test('two server-rendered forms hydrated in separate roots keep labels and messages on their own controls', async ({
  page,
}) => {
  await page.goto('/two-forms.html')
  const first = page.locator('#first-form')
  const second = page.locator('#second-form')
  const firstInput = first.locator('[data-fs-key="email"] input')
  const secondInput = second.locator('[data-fs-key="email"] input')
  await expect.poll(() => hydrated(firstInput)).toBe(true)
  await expect.poll(() => hydrated(secondInput)).toBe(true)

  const firstId = await firstInput.getAttribute('id')
  const secondId = await secondInput.getAttribute('id')
  expect(firstId, 'the first input has no id, so this proves nothing').toBeTruthy()
  expect(secondId).not.toBe(firstId)

  await second.getByText('Second email').click()
  await expect(secondInput).toBeFocused()

  const described = await secondInput.getAttribute('aria-describedby')
  expect(described, 'the second input points at no message').toBeTruthy()
  expect(
    await second.locator('[id="' + String(described) + '"]').count(),
    "the second input's message is not in the second form",
  ).toBe(1)
  expect(await page.locator('[id="' + String(described) + '"]').count()).toBe(1)
})
