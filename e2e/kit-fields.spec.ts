// The browser's own number validation and where a field's error is drawn: jsdom has neither.

import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { STORAGE_KEY, expect, test, transitionsEnd } from './harness.js'
import type { Page } from '@playwright/test'

async function preview(page: Page, kit: string, children: ComponentNode[]): Promise<void> {
  const document = createDocument('Fields', 'fields')
  document.root.children = children
  await page.addInitScript(
    ({ key, text, kitId }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', kitId)
    },
    { key: STORAGE_KEY, text: JSON.stringify(document), kitId: kit },
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
}

for (const kit of ['html', 'mui']) {
  test(`${kit} takes a decimal typed key by key, and the browser calls it valid`, async ({
    page,
  }) => {
    await preview(page, kit, [
      {
        key: 'weightField',
        dataKey: 'weight',
        type: 'NumberField',
        props: { label: prop('Weight') },
        schema: { type: 'number', validations: [{ key: 'required' }] },
      },
    ])
    const weight = page.getByRole('spinbutton', { name: 'Weight', exact: true })
    await expect(weight).toHaveValue('')
    for (const typed of ['1.05', '2.50', '-0.5']) {
      await weight.fill('')
      await weight.pressSequentially(typed)
      await expect(weight).toHaveValue(typed)
      expect(
        await weight.evaluate((input: HTMLInputElement) => input.validity.valid),
        typed + ' is invalid to the browser',
      ).toBe(true)
    }
    await expect(page.locator('.fs-canvas__data pre').first()).toContainText('"weight": -0.5')

    await weight.fill('')
    expect(
      await weight.evaluate((input: HTMLInputElement) => input.validity.valid),
      'the browser validates the empty field itself',
    ).toBe(true)
  })

  test(`${kit} keeps a field's error clear of the next field in a Card`, async ({ page }) => {
    const field = (key: string): ComponentNode => ({
      key,
      type: 'TextField',
      props: { label: prop(key) },
      schema: { type: 'string', validations: [{ key: 'required' }] },
    })
    await preview(page, kit, [
      {
        key: 'card',
        type: 'Card',
        props: { title: prop('Contact') },
        children: [field('email'), field('phone')],
      },
    ])
    await page.getByRole('button', { name: 'Validate', exact: true }).click()
    const error = page.locator('[data-fs-key="email"]').getByRole('alert')
    await expect(error).toBeVisible()
    // Floats MUI's label to where it reaches highest, over the outline.
    await page.getByRole('textbox', { name: 'phone' }).fill('555')
    await transitionsEnd(page)
    const above = (await error.boundingBox())!
    const below = (await page.locator('[data-fs-key="phone"] label').boundingBox())!
    expect(below.y - (above.y + above.height)).toBeGreaterThanOrEqual(4)
  })
}
