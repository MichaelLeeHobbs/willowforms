import { createDocument, instantiate, prop } from '../packages/core/src/factory.js'
import type { ComponentNode } from '../packages/core/src/types.js'
import { htmlKit } from '../packages/kit-html/src/definitions.js'
import { STORAGE_KEY, expect, test } from './harness.js'

// Neither palette's text colour, so text that ignores the Box cannot match it by chance.
const AUTHORED = 'rgb(200, 0, 120)'

for (const theme of ['light', 'dark'] as const) {
  test(`in the ${theme} theme, HTML kit text takes the colour an author sets on its Box`, async ({
    page,
  }) => {
    const doc = createDocument('Coloured section', 'coloured')
    const make = (type: string, label: string): ComponentNode => {
      const def = htmlKit.components.find((each) => each.type === type)
      const node = def && instantiate(def, doc.root)
      if (!node) throw new Error('Could not create ' + type)
      node.key = type
      const named = { Heading: 'text', Text: 'text', Card: 'title' }[type] ?? 'label'
      node.props[named] = prop(label)
      if (type === 'RadioGroup')
        node.props['options'] = prop([
          { label: 'First option', value: 'first' },
          { label: 'Second option', value: 'second' },
        ])
      return node
    }
    doc.root.children = [
      {
        key: 'section',
        type: 'Box',
        props: {},
        css: { any: 'color: ' + AUTHORED },
        children: [
          make('Heading', 'Welcome'),
          make('Text', 'Everyone is welcome.'),
          make('RadioGroup', 'How will you attend?'),
          make('Switch', 'Send me reminders'),
          {
            ...make('Card', 'Details'),
            children: [{ ...make('Text', 'On the card'), key: 'onCard' }],
          },
        ],
      },
    ]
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

    const section = page.locator('[data-fs-key="section"]')
    await expect(section).toHaveCSS('color', AUTHORED)
    const drawn = {
      heading: section.locator('[data-fs-key="Heading"]'),
      text: section.locator('[data-fs-key="Text"]'),
      radio: section.getByText('First option', { exact: true }),
      switch: section.getByText('Send me reminders', { exact: true }),
    }
    for (const [name, element] of Object.entries(drawn)) {
      await expect(element, name).toHaveCSS('color', AUTHORED)
    }

    // A card paints its own surface, so its text keeps the palette's colour.
    await expect(section.locator('[data-fs-key="onCard"]')).toHaveCSS(
      'color',
      theme === 'light' ? 'rgb(22, 24, 29)' : 'rgb(238, 240, 244)',
    )
  })
}
