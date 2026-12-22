// What a number or date input shows for a value it cannot read, and where the caret goes when its
// type changes under someone's typing, are the browser's own.

import type { ComponentNode } from '../packages/core/src/index.js'
import { prop } from '../packages/core/src/index.js'
import { expect, formOf, previewForm, test } from './harness.js'

const field = (type: string, dataKey: string, label: string, dataType: string): ComponentNode => ({
  key: type + '_' + dataKey,
  dataKey,
  type,
  props: { label: prop(label) },
  schema: { type: dataType as 'string', validations: [] },
})

for (const kit of ['mui', 'html'] as const) {
  test(`CAT-INP-08: ${kit} shows an answer of another type until the person corrects it`, async ({
    page,
  }) => {
    // Two questions on one answer, which have to declare one type: the first of each pair still
    // stores an answer the second one's input cannot show.
    await previewForm(
      page,
      kit,
      formOf(
        field('Checkbox', 'count', 'Any guests', 'number'),
        field('NumberField', 'count', 'Guests', 'number'),
        field('NumberField', 'day', 'Day as a number', 'date'),
        field('DatePicker', 'day', 'Day', 'date'),
      ),
    )
    const guests = page.getByLabel('Guests', { exact: true })
    const day = page.getByLabel('Day', { exact: true })

    await page.getByRole('checkbox', { name: 'Any guests' }).check()
    await expect(guests).toHaveValue('true')
    await guests.press('End')
    await page.keyboard.press('Backspace')
    await expect(guests).toHaveValue('tru')
    await expect(guests).toHaveAttribute('type', 'text')
    await guests.press('ControlOrMeta+a')
    await page.keyboard.type('12.5')
    await expect(guests).toHaveValue('12.5')
    await expect(guests).toHaveAttribute('type', 'number')
    await expect(guests).toBeFocused()

    await page.getByLabel('Day as a number', { exact: true }).fill('20260304')
    await expect(day).toHaveValue('20260304')
    await day.press('ControlOrMeta+a')
    await page.keyboard.press('Delete')
    await expect(day).toHaveAttribute('type', 'date')
    await expect(day).toBeFocused()
    await day.fill('2026-03-04')
    await expect(day).toHaveValue('2026-03-04')
  })
}
