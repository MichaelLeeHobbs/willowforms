// `two-forms.html` loads the HTML kit's stylesheet and no other, so nothing here is the playground's.

import { expect, test } from '@playwright/test'

test('html text inputs stay inside their field on a page with no box-sizing reset', async ({
  page,
}) => {
  await page.goto('/two-forms.html')
  const field = page.locator('#first-form [data-fs-key="email"]')
  const input = field.getByRole('textbox', { name: 'First email' })
  await expect(input).toBeVisible()

  const outer = (await field.boundingBox())!
  const inner = (await input.boundingBox())!
  expect(inner.x).toBeCloseTo(outer.x, 0)
  expect(inner.width).toBeCloseTo(outer.width, 0)
})

test('HOST-THM-15: a host forces the light or dark palette from an element around the form', async ({
  page,
}) => {
  const LIGHT = '#ffffff'
  const DARK = '#16181d'
  await page.goto('/two-forms.html')
  const first = page.locator('#first-form .fsh-screen')
  const second = page.locator('#second-form .fsh-screen')
  await expect(first).toBeVisible()
  const force = (selector: string, theme: string | null): Promise<void> =>
    page.locator(selector).evaluate((element, value) => {
      if (value === null) element.removeAttribute('data-fsh-theme')
      else element.setAttribute('data-fsh-theme', value)
    }, theme)
  const expectSurfaces = async (one: string, two: string): Promise<void> => {
    await expect(first).toHaveCSS('--fsh-surface', one)
    await expect(second).toHaveCSS('--fsh-surface', two)
  }

  await page.emulateMedia({ colorScheme: 'dark' })
  await expectSurfaces(DARK, DARK)
  await force('html', 'light')
  await expectSurfaces(LIGHT, LIGHT)
  await force('#second-form', 'dark')
  await expectSurfaces(LIGHT, DARK)

  await page.emulateMedia({ colorScheme: 'light' })
  await expectSurfaces(LIGHT, DARK)
  await force('html', 'dark')
  await force('#second-form', 'light')
  await expectSurfaces(DARK, LIGHT)
  await force('html', null)
  await expectSurfaces(LIGHT, LIGHT)
})

test("a host's dark value follows the palette it forces from around the form", async ({ page }) => {
  await page.goto('/two-forms.html')
  const screen = page.locator('#first-form .fsh-screen')
  await expect(screen).toBeVisible()
  // What the theming spec tells a host to write.
  await page.addStyleTag({
    content: `
      .fsh-screen { --fsh-accent: #6d28d9 }
      @media (prefers-color-scheme: dark) {
        .fsh-screen:not([data-fsh-theme='light'], [data-fsh-theme='light'] *) { --fsh-accent: #c4b5fd }
      }
      .fsh-screen[data-fsh-theme='dark'],
      [data-fsh-theme='dark'] .fsh-screen:not([data-fsh-theme='light']) { --fsh-accent: #c4b5fd }`,
  })
  for (const system of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: system })
    for (const forced of ['light', 'dark', null]) {
      await page.locator('html').evaluate((element, value) => {
        if (value === null) element.removeAttribute('data-fsh-theme')
        else element.setAttribute('data-fsh-theme', value)
      }, forced)
      const dark = (forced ?? system) === 'dark'
      const where = `${forced ?? 'nothing'} forced on a ${system} system`
      await expect(screen, where).toHaveCSS('--fsh-surface', dark ? '#16181d' : '#ffffff')
      await expect(screen, where).toHaveCSS('--fsh-accent', dark ? '#c4b5fd' : '#6d28d9')
    }
  }
})
