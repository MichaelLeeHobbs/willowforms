import { createDocument, instantiate, prop } from '../packages/core/src/factory.js'
import { htmlKit } from '../packages/kit-html/src/definitions.js'
import { STORAGE_KEY, expect, test } from './harness.js'

test('the HTML kit leaves no browser margin on its checkbox and radio inputs', async ({ page }) => {
  const doc = createDocument('Choices', 'choices')
  for (const type of ['Checkbox', 'RadioGroup']) {
    const def = htmlKit.components.find((each) => each.type === type)
    const node = def && instantiate(def, doc.root)
    if (!node) throw new Error('Could not create ' + type)
    node.key = type
    node.props['label'] = prop(type + ' question')
    if (type === 'RadioGroup')
      node.props['options'] = prop([
        { label: 'First option', value: 'first' },
        { label: 'Second option', value: 'second' },
      ])
    doc.root.children?.push(node)
  }
  await page.addInitScript(
    ({ key, text }) => {
      localStorage.setItem(key, text)
      localStorage.setItem('willowforms.playground.kit', 'html')
    },
    { key: STORAGE_KEY, text: JSON.stringify(doc) },
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  const form = page.locator('[data-fs-key="root"]')
  const inputs = form.locator('input[type="checkbox"], input[type="radio"]')
  await expect(inputs).toHaveCount(3)
  const margins = await inputs.evaluateAll((each) =>
    each.map((input) => {
      const style = getComputedStyle(input)
      return [
        input.getAttribute('type'),
        style.marginTop,
        style.marginRight,
        style.marginBottom,
        style.marginLeft,
      ].join(' ')
    }),
  )

  expect(margins).toEqual([
    'checkbox 0px 0px 0px 0px',
    'radio 0px 0px 0px 0px',
    'radio 0px 0px 0px 0px',
  ])
})
