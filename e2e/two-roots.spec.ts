// Whether one form's stylesheet reaches another form's elements needs a browser's cascade.

import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

const style = (target: Locator, property: 'backgroundColor' | 'color'): Promise<string> =>
  target.evaluate((element, name) => getComputedStyle(element)[name], property)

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
  await page.goto('/two-forms.html')

  const first = page.locator('#first-form')
  const second = page.locator('#second-form')
  const firstRoot = first.locator('[data-fs-key="root"]')
  const secondRoot = second.locator('[data-fs-key="root"]')
  const firstEmail = first.locator('[data-fs-key="email"]')
  const secondEmail = second.locator('[data-fs-key="email"]')
  await expect(firstEmail).toBeVisible()
  await expect(secondEmail).toBeVisible()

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
