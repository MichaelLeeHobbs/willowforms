// What a browser does with the focus of a button that leaves, or is disabled, is its own.

import { createDocument, prop } from '../packages/core/src/index.js'
import { expect, previewForm, test } from './harness.js'

for (const kit of ['mui', 'html'] as const) {
  test(`A11Y-FORM-31: ${kit} keeps focus in the list when a row is removed`, async ({ page }) => {
    const form = createDocument('Guests', 'guests')
    form.root.children = [
      {
        key: 'guests',
        type: 'Repeater',
        props: { label: prop('Guest') },
        schema: { type: 'array', validations: [{ key: 'minItems', value: 1 }] },
        children: [
          {
            key: 'name',
            type: 'TextField',
            props: { label: prop('Name') },
            schema: { type: 'string', validations: [] },
          },
        ],
      },
    ]
    await previewForm(page, kit, form)
    const add = page.getByRole('button', { name: 'Add Guest' })
    const remove = (item: number): ReturnType<typeof page.getByRole> =>
      page.getByRole('button', { name: `Remove Guest item ${String(item)}` })
    for (let row = 1; row <= 4; row += 1) {
      await add.click()
      await expect(remove(row)).toBeVisible()
    }

    await remove(2).press('Enter')
    await expect(remove(4)).toHaveCount(0)
    await expect(remove(2)).toBeFocused()
    await remove(3).press('Enter')
    await expect(remove(3)).toHaveCount(0)
    await expect(add).toBeFocused()
    await remove(1).press('Enter')
    await expect(remove(1)).toBeDisabled()
    await expect(add).toBeFocused()
  })
}
