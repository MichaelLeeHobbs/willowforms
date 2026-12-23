import { expect, test } from '@playwright/test'
import { createDocument, prop } from '../packages/core/src/index.js'
import type { ComponentNode } from '../packages/core/src/index.js'
import { audit, formOf, previewForm, requiredFields, transitionsEnd } from './harness.js'
import type { Locator } from '@playwright/test'

for (const kit of ['html', 'mui']) {
  test(`CAT-LAY-18: ${kit} compact density hides no label, helper text or error`, async ({
    page,
  }) => {
    const document = formOf(...requiredFields())
    document.root.props['density'] = prop('compact')
    await previewForm(page, kit, document)
    await expect(page.locator('[data-fs-key="root"]')).toHaveAttribute('data-fs-density', 'compact')

    // Text hidden for the eye alone still has a box, of one pixel or clipped to nothing.
    const legible = async (text: Locator): Promise<void> => {
      await text.scrollIntoViewIfNeeded()
      const { height, clip, drawn } = await text.evaluate((element) => ({
        height: element.getBoundingClientRect().height,
        clip: getComputedStyle(element).clipPath,
        drawn: element.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      }))
      const which = await text.textContent()
      expect(drawn, which + ' is not drawn').toBe(true)
      expect(clip, which + ' is clipped').toBe('none')
      expect(height, which + ' is too small to read').toBeGreaterThanOrEqual(10)
    }

    const types = document.root.children!.map(({ type }) => type)
    const field = (type: string): Locator => page.locator(`[data-fs-key="${type}"]`)
    for (const type of types) {
      // Material UI repeats a label, hidden, inside the outline it cuts a gap in.
      await legible(
        field(type)
          .getByText(type + ' question')
          .first(),
      )
      await legible(field(type).getByText('Hint for ' + type))
    }
    for (const option of ['One', 'Two']) await legible(field('RadioGroup').getByText(option))
    await page.getByRole('button', { name: 'Validate', exact: true }).click()
    await transitionsEnd(page)
    for (const type of types) {
      await legible(
        field(type)
          .getByText(type + ' question')
          .first(),
      )
      await legible(field(type).getByRole('alert'))
    }
  })

  test(`${kit} imports density, inherits it, and keeps section overrides and errors usable`, async ({
    page,
  }) => {
    const document = createDocument('Density', 'density')
    const field = (key: string): ComponentNode => ({
      key: key.replaceAll(' ', ''),
      type: 'TextField',
      props: { label: prop(key), helperText: prop('A short hint.') },
      schema: { type: 'string', validations: [{ key: 'required' }] },
    })
    document.root.props['density'] = prop('compact')
    document.root.children = [
      { key: 'autoGroup', type: 'Stack', props: {}, children: [field('Compact field')] },
      {
        key: 'comfortableGroup',
        type: 'Stack',
        props: { density: prop('comfortable') },
        children: [field('Comfortable field')],
      },
      {
        key: 'explicitGap',
        type: 'Stack',
        props: { gap: prop(29) },
        children: [field('Another field')],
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
    await page.getByRole('tab', { name: 'Settings', exact: true }).click()
    await expect(page.getByRole('combobox', { name: 'Form density' })).toHaveValue('compact')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    const compact = page.getByRole('textbox', { name: 'Compact field', exact: true })
    const comfortable = page.getByRole('textbox', { name: 'Comfortable field', exact: true })
    expect((await compact.boundingBox())!.height).toBeLessThan(
      (await comfortable.boundingBox())!.height - 4,
    )
    await expect(compact).toHaveAccessibleDescription('A short hint.')
    expect(
      await page
        .locator('[data-fs-key="autoGroup"]')
        .evaluate((element) => getComputedStyle(element).gap),
    ).toBe('12px')
    expect(
      await page
        .locator('[data-fs-key="explicitGap"]')
        .evaluate((element) => getComputedStyle(element).gap),
    ).toBe('29px')
    await page.getByRole('button', { name: 'Validate', exact: true }).click()
    await expect(compact).toHaveAttribute('aria-invalid', 'true')
    await expect(compact).toHaveAccessibleDescription(/required/i)
    await compact.fill('Answered')
    await comfortable.fill('Answered')
    await page.getByRole('textbox', { name: 'Another field', exact: true }).fill('Answered')
    await expect(compact).not.toHaveAttribute('aria-invalid', 'true')
    for (const theme of ['light', 'dark']) {
      await page.getByLabel('Designer theme').selectOption(theme)
      await transitionsEnd(page)
      expect(await audit(page.locator('[data-fs-key="root"]'))).toEqual([])
    }
    await page.getByRole('button', { name: 'Back to editing' }).click()
    await page.getByRole('combobox', { name: 'Form density' }).selectOption('comfortable')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    expect((await compact.boundingBox())!.height).toBeCloseTo(
      (await comfortable.boundingBox())!.height,
      0,
    )
  })
}

for (const [bidi, code, label] of [
  ['ltr', 'en', 'Species / ancestry'],
  ['rtl', 'ar', 'السلالة / أصل الشخصية'],
] as const) {
  test(`mui keeps a field's whole label inside the gap in its outline, at every density, ${bidi}`, async ({
    page,
  }) => {
    const document = formOf(
      ...['inherit', 'comfortable', 'compact'].map((density) => ({
        key: density,
        type: 'Stack',
        props: { density: prop(density) },
        children: ['TextField', 'TextArea', 'NumberField', 'DatePicker', 'Select'].flatMap((type) =>
          [true, false].map((required) => ({
            key: [density, type, required ? 'required' : 'optional'].join('_'),
            type,
            props: { label: prop(label), ...(type === 'Select' ? { options: prop(['5']) } : {}) },
            schema: {
              type: type === 'NumberField' ? ('number' as const) : ('string' as const),
              validations: required ? [{ key: 'required' as const }] : [],
            },
          })),
        ),
      })),
    )
    document.languages = [{ code, name: code, bidi }]
    document.defaultLanguage = code
    await previewForm(page, 'mui', document)
    await expect(page.locator('[data-fs-key="root"]')).toHaveAttribute('dir', bidi)

    // Outside compact density an empty field's label rests inside it, where there is no gap.
    for (const type of ['TextField', 'TextArea', 'NumberField'])
      for (const box of await page.locator(`[data-fs-key*="_${type}_"]`).all())
        await box.locator('input, textarea:not([aria-hidden])').fill('5')
    for (const select of await page
      .locator('[data-fs-key*="_Select_"]')
      .getByRole('combobox')
      .all()) {
      await select.click()
      await page.getByRole('option', { name: '5', exact: true }).click()
    }
    await transitionsEnd(page)

    const fields = page.locator('.MuiFormControl-root:has(legend)')
    await expect(fields).toHaveCount(30)
    const room = await fields.evaluateAll((elements) =>
      elements.map((element) => {
        const text = element.ownerDocument.createRange()
        text.selectNodeContents(element.querySelector('.MuiInputLabel-root')!)
        const drawn = text.getBoundingClientRect()
        const gap = element.querySelector('legend')!.getBoundingClientRect()
        return {
          field: element.closest('[data-fs-key]')!.getAttribute('data-fs-key')!,
          left: drawn.left - gap.left,
          right: gap.right - drawn.right,
        }
      }),
    )
    // Material UI leaves 5 pixels each side.
    for (const { field, left, right } of room) {
      expect.soft(Math.abs(left - 5), `${field} has ${left}px on the left`).toBeLessThan(1.5)
      expect.soft(Math.abs(right - 5), `${field} has ${right}px on the right`).toBeLessThan(1.5)
    }
  })
}
