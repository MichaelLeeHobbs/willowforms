import { createDocument, instantiate, prop } from '../packages/core/src/factory.js'
import { htmlKit } from '../packages/kit-html/src/definitions.js'
import { contrast, rgbToHex } from '../test/contrast.js'
import { STORAGE_KEY, expect, test } from './harness.js'

// A browser check: without a rule of its own, a placeholder keeps the browser's colour.
for (const theme of ['light', 'dark'] as const) {
  test(`HTML kit placeholders clear AA on their field in the ${theme} theme`, async ({ page }) => {
    const doc = createDocument('Placeholders', 'placeholders')
    const placeholders = htmlKit.components.filter((def) =>
      def.props.some((schema) => schema.name === 'placeholder'),
    )
    for (const def of placeholders) {
      const node = instantiate(def, doc.root)
      if (!node) throw new Error('Could not create ' + def.type)
      node.props['label'] = prop(def.type + ' question')
      node.props['placeholder'] = prop('Hint for ' + def.type)
      doc.root.children?.push(node)
    }
    await page.emulateMedia({ colorScheme: theme })
    await page.addInitScript(
      ({ key, text }) => {
        localStorage.setItem(key, text)
        localStorage.setItem('willowforms.playground.kit', 'html')
      },
      { key: STORAGE_KEY, text: JSON.stringify(doc) },
    )
    await page.goto('/')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()

    const fields = page
      .locator('[data-fs-key="root"]')
      .locator(':is(input, textarea)[placeholder]:not([placeholder=""])')
    // TextField and TextArea: a Select's placeholder is an option, drawn in the field's own colour.
    await expect(fields).toHaveCount(2)
    const drawn = await fields.evaluateAll((elements) =>
      elements.map((element) => {
        const placeholder = getComputedStyle(element, '::placeholder')
        return {
          name: element.getAttribute('placeholder') ?? '',
          text: placeholder.color,
          opacity: placeholder.opacity,
          behind: getComputedStyle(element).backgroundColor,
        }
      }),
    )
    const unreadable = drawn
      .map(({ name, text, opacity, behind }) => ({
        name,
        // `contrast` takes no alpha.
        ratio: opacity === '1' ? contrast(rgbToHex(text), rgbToHex(behind)) : 0,
      }))
      .filter(({ ratio }) => ratio < 4.5)
      .map(({ name, ratio }) => name + ': ' + ratio.toFixed(2))

    expect(unreadable).toEqual([])
  })
}
