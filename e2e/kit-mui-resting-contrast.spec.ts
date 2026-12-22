// The cascade between Material UI's rules and the kit's, and a phone's hover, need a browser.

import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { contrast, flatten, rgbToHex } from '../test/contrast.js'
import type { Page } from '@playwright/test'
import { expect, previewForm, test, transitionsEnd } from './harness.js'

const OUTLINED = ['TextField', 'TextArea', 'NumberField', 'DatePicker', 'Select']

const node = (type: string): ComponentNode => ({
  key: type,
  type,
  props: { label: prop(type) },
  schema: { type: type === 'Switch' ? 'boolean' : 'string', validations: [] },
})

async function open(page: Page): Promise<void> {
  const form = createDocument('Resting controls', 'resting')
  form.root.children = [...OUTLINED, 'Switch'].map(node)
  await previewForm(page, 'mui', form)
  await expect(page.getByRole('switch', { name: 'Switch' })).toBeVisible()
  await page.mouse.move(0, 0)
  await transitionsEnd(page)
}

const outline = (page: Page, type: string): Promise<string> =>
  page
    .locator(`[data-fs-key="${type}"] .MuiOutlinedInput-notchedOutline`)
    .evaluate((element) => getComputedStyle(element).borderTopColor)

const formBackground = (page: Page): Promise<string> =>
  page
    .locator('[data-fs-key="root"]')
    .evaluate((element) => getComputedStyle(element).backgroundColor)

for (const theme of ['light', 'dark'] as const) {
  test(`A11Y-VIS-13: the ${theme} Material UI kit draws resting outlines and an off switch at 3:1`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme })
    await open(page)
    const behind = await formBackground(page)
    for (const type of OUTLINED) {
      const drawn = flatten(await outline(page, type), 1, behind)
      expect(contrast(drawn, rgbToHex(behind)), type).toBeGreaterThanOrEqual(3)
    }

    const track = page.locator('.MuiSwitch-track')
    const look = (): Promise<{ colour: string; opacity: number }> =>
      track.evaluate((element) => {
        const { backgroundColor, opacity } = getComputedStyle(element)
        return { colour: backgroundColor, opacity: Number(opacity) }
      })
    const off = await look()
    expect(
      contrast(flatten(off.colour, off.opacity, behind), rgbToHex(behind)),
    ).toBeGreaterThanOrEqual(3)
    await page.getByRole('switch', { name: 'Switch' }).check()
    await transitionsEnd(page)
    const on = await look()
    expect(on.opacity).toBe(0.5)
    expect(on.colour).not.toBe(off.colour)
  })
}

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('A11Y-VIS-13: a field the respondent tapped and left keeps its outline', async ({
    page,
  }) => {
    await open(page)
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true)
    const resting = await outline(page, 'TextField')
    const field = page.getByRole('textbox', { name: 'TextField' })
    await field.scrollIntoViewIfNeeded()
    await field.hover()
    await transitionsEnd(page)
    expect(
      await page.locator('[data-fs-key="TextField"] .MuiOutlinedInput-root:hover').count(),
      'the field is not hovered',
    ).toBe(1)
    expect(await outline(page, 'TextField')).toBe(resting)
    await field.focus()
    await transitionsEnd(page)
    expect(await outline(page, 'TextField'), 'the focus border').not.toBe(resting)
  })
})
