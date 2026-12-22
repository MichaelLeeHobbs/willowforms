// The browser's own number validation and where a field's error is drawn: jsdom has neither.

import { prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { expect, formOf, previewForm, requiredFields, test, transitionsEnd } from './harness.js'
import type { Locator, Page } from '@playwright/test'

async function preview(page: Page, kit: string, children: ComponentNode[]): Promise<void> {
  await previewForm(page, kit, formOf(...children))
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

  test(`CAT-INP-09: ${kit} draws a field's helper text beneath it, and its error in that place`, async ({
    page,
  }) => {
    const fields = requiredFields()
    const types = fields.map(({ type }) => type)
    await preview(page, kit, fields)
    const field = (type: string): Locator => page.locator(`[data-fs-key="${type}"]`)
    const beneath = async (type: string, message: Locator): Promise<void> => {
      const controls = field(type).locator(
        ':is(input, textarea, select, [role="combobox"]):not([aria-hidden="true"])',
      )
      const bottoms = await controls.evaluateAll((all) =>
        all.map((each) => each.getBoundingClientRect().bottom),
      )
      const { y } = (await message.boundingBox())!
      expect(bottoms.length, type).toBeGreaterThan(0)
      expect(y, type).toBeGreaterThanOrEqual(Math.max(...bottoms) - 1)
    }

    for (const type of types) {
      await expect(field(type).getByRole('alert')).toHaveCount(0)
      await beneath(type, field(type).getByText('Hint for ' + type, { exact: true }))
    }
    await page.getByRole('button', { name: 'Validate', exact: true }).click()
    for (const type of types) {
      await expect(field(type).getByText('Hint for ' + type, { exact: true })).toHaveCount(0)
      await expect(field(type).getByRole('alert')).toContainText(/required/i)
      await beneath(type, field(type).getByRole('alert'))
    }
    await page.getByRole('textbox', { name: 'TextField question' }).fill('Answered')
    await expect(field('TextField').getByRole('alert')).toHaveCount(0)
    await expect(field('TextField').getByText('Hint for TextField', { exact: true })).toBeVisible()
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
