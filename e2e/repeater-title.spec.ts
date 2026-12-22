import { createDocument, prop } from '../packages/core/src/index.js'
import { expect, previewForm, test } from './harness.js'

for (const kit of ['html', 'mui']) {
  test(`${kit} draws a repeater's label above its rows and a box round each row`, async ({
    page,
  }) => {
    const form = createDocument('Contacts', 'contacts')
    form.root.children = [
      {
        key: 'contacts',
        type: 'Repeater',
        props: { label: prop('Emergency contacts'), gap: prop(20) },
        schema: { type: 'array', validations: [] },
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
    const group = page.getByRole('group', { name: 'Emergency contacts', exact: true })
    const add = page.getByRole('button', { name: 'Add Emergency contacts' })
    await add.click()
    await add.click()

    const box = async (
      key: 'title' | 'first' | 'second' | 'add',
    ): Promise<{ top: number; bottom: number }> => {
      const target = {
        title: group.getByText('Emergency contacts', { exact: true }),
        first: group.locator(':scope > :nth-child(2)'),
        second: group.locator(':scope > :nth-child(3)'),
        add,
      }[key]
      await expect(target).toBeVisible()
      const { y, height } = (await target.boundingBox())!
      return { top: y, bottom: y + height }
    }
    const [title, first, second, button] = [
      await box('title'),
      await box('first'),
      await box('second'),
      await box('add'),
    ]
    expect(first.top - title.bottom).toBeCloseTo(20, 0)
    expect(second.top - first.bottom).toBeCloseTo(20, 0)
    expect(button.top - second.bottom, 'the Add button').toBeCloseTo(20, 0)

    for (const row of [2, 3]) {
      const border = group.locator(`:scope > :nth-child(${String(row)})`)
      await expect(border).toHaveCSS('border-top-width', '1px')
      await expect(border).toHaveCSS('border-top-style', 'solid')
    }
  })
}
