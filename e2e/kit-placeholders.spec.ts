import { createDocument, instantiate, prop } from '../packages/core/src/factory.js'
import type { Kit } from '../packages/core/src/index.js'
import { htmlKit } from '../packages/kit-html/src/definitions.js'
import { muiKit } from '../packages/kit-mui/src/definitions.js'
import { contrast, flatten, rgbToHex } from '../test/contrast.js'
import type { Locator } from '@playwright/test'
import { STORAGE_KEY, expect, test } from './harness.js'

const KITS: [string, Kit][] = [
  ['html', htmlKit],
  ['mui', muiKit],
]

// A browser check: without a rule of its own, a placeholder keeps the browser's or the library's colour.
for (const [kitId, kit] of KITS) {
  for (const theme of ['light', 'dark'] as const) {
    test(`A11Y-VIS-11: ${kitId} kit placeholders clear AA on their field in the ${theme} theme`, async ({
      page,
    }) => {
      const document = createDocument('Placeholders', 'placeholders')
      const placeholders = kit.components.filter((def) =>
        def.props.some((schema) => schema.name === 'placeholder'),
      )
      for (const def of placeholders) {
        const node = instantiate(def, document.root)
        if (!node) throw new Error('Could not create ' + def.type)
        node.props['label'] = prop(def.type + ' question')
        node.props['placeholder'] = prop('Hint for ' + def.type)
        document.root.children?.push(node)
      }
      await page.emulateMedia({ colorScheme: theme })
      await page.addInitScript(
        ({ key, text, id }) => {
          localStorage.setItem(key, text)
          localStorage.setItem('willowforms.playground.kit', id)
        },
        { key: STORAGE_KEY, text: JSON.stringify(document), id: kitId },
      )
      await page.goto('/')
      await page.getByRole('button', { name: 'Preview', exact: true }).click()

      const fields = page
        .locator('[data-fs-key="root"]')
        .locator(':is(input, textarea)[placeholder]:not([placeholder=""])')
      // TextField and TextArea: a Select's placeholder is an option, drawn in the field's own colour.
      await expect(fields).toHaveCount(2)
      // MUI fades a placeholder in; its end state is what a respondent reads.
      await page.addStyleTag({ content: '*::placeholder { transition: none !important }' })
      const measure = (
        field: Locator,
        state: string,
      ): Promise<{ name: string; text: string; opacity: number; behind: string }> =>
        field.evaluate((element, at) => {
          const placeholder = getComputedStyle(element, '::placeholder')
          let behind: string | undefined
          for (let node: Element | null = element; node && !behind; node = node.parentElement) {
            const colour = getComputedStyle(node).backgroundColor
            if (colour === 'rgba(0, 0, 0, 0)') continue
            if (colour.startsWith('rgba(')) throw new Error('a translucent background: ' + colour)
            behind = colour
          }
          if (!behind) throw new Error('nothing opaque behind ' + element.outerHTML)
          return {
            name: (element.getAttribute('placeholder') ?? '') + ' ' + at,
            text: placeholder.color,
            opacity: Number(placeholder.opacity),
            behind,
          }
        }, state)
      const drawn = []
      for (const field of await fields.all()) {
        if (kitId === 'mui') {
          // MUI hides it under a label resting in the field; a readable colour must not undo that.
          expect(
            await field.evaluate((element) => getComputedStyle(element, '::placeholder').opacity),
          ).toBe('0')
        } else {
          drawn.push(await measure(field, 'at rest'))
        }
        await field.focus()
        drawn.push(await measure(field, 'focused'))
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
