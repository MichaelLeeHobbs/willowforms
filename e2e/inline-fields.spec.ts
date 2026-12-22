import { expect, test } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import { audit, formOf, previewForm, transitionsEnd } from './harness.js'

for (const kit of ['html', 'mui']) {
  test(`CAT-INP-12: ${kit} draws an inline control at its Input width, and never under 40 pixels`, async ({
    page,
  }) => {
    const widths = [
      { authored: 150, drawn: 150 },
      { authored: 41, drawn: 41 },
      { authored: 39, drawn: 40 },
      { authored: 0, drawn: 40 },
    ]
    const types = ['NumberField', 'Select']
    const cases = types.flatMap((type) =>
      widths.map((each) => ({ ...each, type, key: type + String(each.authored) })),
    )
    await previewForm(
      page,
      kit,
      formOf(
        ...cases.map(({ key, type, authored }) => ({
          key,
          type,
          props: {
            label: prop('Question'),
            inlineLabel: prop(true),
            inputWidth: prop(authored),
          },
        })),
      ),
    )
    const drawn = async (key: string): Promise<number> => {
      const field = page.locator(`[data-fs-key="${key}"]`)
      // What holds the border: in Material UI, the box round the input.
      const control = field.locator(kit === 'html' ? 'input, select' : '.MuiInputBase-root')
      return Math.round((await control.boundingBox())!.width)
    }
    for (const { key, drawn: expected } of cases)
      expect(await drawn(key), key).toBe(expected)
  })

  test(`${kit} inline fields keep labels, control widths, errors, and keyboard input usable`, async ({
    page,
  }) => {
    const document = createDocument('Compact records', 'inline-fields')
    document.root.props = { density: prop('compact'), maxWidth: prop(420) }
    document.root.children = [
      {
        key: 'bonus',
        type: 'NumberField',
        props: {
          label: prop('Investigation bonus'),
          inlineLabel: prop(true),
          inputWidth: prop(64),
        },
        schema: { type: 'number', validations: [{ key: 'required' }] },
      },
      {
        key: 'training',
        type: 'Select',
        props: {
          label: prop('Investigation training'),
          inlineLabel: prop(true),
          inputWidth: prop(140),
          options: prop([{ label: 'Proficient', value: 'trained' }]),
        },
        schema: { type: 'string', validations: [{ key: 'required' }] },
      },
    ]
    await page.addInitScript(
      ({ json, kitId }) => {
        localStorage.setItem('willowforms.playground.document', json)
        localStorage.setItem('willowforms.playground.kit', kitId)
      },
      { json: JSON.stringify(document), kitId: kit },
    )
    await page.goto('/')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const form = page.locator('[data-fs-key="root"]')
    const bonus = form.getByRole('spinbutton', { name: 'Investigation bonus', exact: true })
    const training = form.getByRole('combobox', { name: /Investigation training/ })
    for (const [key, width] of [
      ['bonus', 64],
      ['training', 140],
    ] as const) {
      const field = form.locator(`[data-fs-key="${key}"]`)
      // Material UI 9 draws a Select's label as a `div`.
      const label = (await field.locator('label, .MuiInputLabel-root').boundingBox())!
      const input = (await (key === 'bonus' ? bonus : training).boundingBox())!
      expect(input.x).toBeGreaterThan(label.x + label.width - 1)
      expect(Math.abs(input.y + input.height / 2 - label.y - label.height / 2)).toBeLessThan(2)
      expect(Math.abs(input.width - width)).toBeLessThan(4)
    }
    await page.getByRole('button', { name: 'Validate', exact: true }).click()
    await expect(bonus).toHaveAttribute('aria-invalid', 'true')
    await expect(bonus).toHaveAccessibleDescription(/required/i)
    await expect(training).toHaveAccessibleDescription(/required/i)
    await bonus.fill('3')
    await bonus.press('ArrowUp')
    if (kit === 'html') await training.selectOption('trained')
    else {
      await training.click()
      await page.getByRole('option', { name: 'Proficient', exact: true }).click()
    }
    await expect(bonus).toHaveValue('4')
    await expect(bonus).not.toHaveAttribute('aria-invalid', 'true')
    await expect(training).not.toHaveAttribute('aria-invalid', 'true')
    for (const theme of ['light', 'dark']) {
      await page.getByLabel('Designer theme').selectOption(theme)
      await transitionsEnd(page)
      expect(await audit(form)).toEqual([])
    }
  })
}
