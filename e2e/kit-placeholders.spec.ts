import { createDocument, instantiate, prop } from '../packages/core/src/factory.js'
import type { Kit } from '../packages/core/src/index.js'
import { htmlKit } from '../packages/kit-html/src/definitions.js'
import { muiKit } from '../packages/kit-mui/src/definitions.js'
import { contrast, flatten, rgbToHex } from '../test/contrast.js'
import { STORAGE_KEY, expect, test, transitionsEnd } from './harness.js'

const KITS: [string, Kit][] = [
  ['html', htmlKit],
  ['mui', muiKit],
]

// A browser check: without a rule of its own, a placeholder keeps the browser's or the library's colour.
for (const [kitId, kit] of KITS) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${kitId} kit placeholders clear AA on their field in the ${theme} theme`, async ({
      page,
    }) => {
      const doc = createDocument('Placeholders', 'placeholders')
      const placeholders = kit.components.filter((def) =>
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
        ({ key, text, id }) => {
          localStorage.setItem(key, text)
          localStorage.setItem('willowforms.playground.kit', id)
        },
        { key: STORAGE_KEY, text: JSON.stringify(doc), id: kitId },
      )
      await page.goto('/')
      await page.getByRole('button', { name: 'Preview', exact: true }).click()

      const fields = page
        .locator('[data-fs-key="root"]')
        .locator(':is(input, textarea)[placeholder]:not([placeholder=""])')
      // TextField and TextArea: a Select's placeholder is an option, drawn in the field's own colour.
      await expect(fields).toHaveCount(2)
      const drawn = []
      for (const field of await fields.all()) {
        if (kitId === 'mui') {
          // MUI hides it under a label resting in the field; a readable colour must not undo that.
          expect(
            await field.evaluate((element) => getComputedStyle(element, '::placeholder').opacity),
          ).toBe('0')
        }
        // MUI draws a placeholder only while its field has focus.
        await field.focus()
        // And fades it in, so read it where the fade ends.
        await transitionsEnd(page)
        drawn.push(
          await field.evaluate((element) => {
            const placeholder = getComputedStyle(element, '::placeholder')
            let behind: string | undefined
            for (let at: Element | null = element; at && !behind; at = at.parentElement) {
              const colour = getComputedStyle(at).backgroundColor
              if (colour === 'rgba(0, 0, 0, 0)') continue
              if (colour.startsWith('rgba(')) throw new Error('a translucent background: ' + colour)
              behind = colour
            }
            if (!behind) throw new Error('nothing opaque behind ' + element.outerHTML)
            return {
              name: element.getAttribute('placeholder') ?? '',
              text: placeholder.color,
              opacity: Number(placeholder.opacity),
              behind,
            }
          }),
        )
      }
      const unreadable = drawn
        .map(({ name, text, opacity, behind }) => ({
          name,
          ratio: contrast(flatten(text, opacity, behind), rgbToHex(behind)),
        }))
        .filter(({ ratio }) => ratio < 4.5)
        .map(({ name, ratio }) => name + ': ' + ratio.toFixed(2))

      expect(unreadable).toEqual([])
    })
  }
}
