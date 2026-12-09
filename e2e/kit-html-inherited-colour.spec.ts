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
    const document = createDocument('Coloured section', 'coloured')
    const make = (type: string, label: string): ComponentNode => {
      const def = htmlKit.components.find((each) => each.type === type)
      const node = def && instantiate(def, document.root)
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
    document.root.children = [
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
      { key: STORAGE_KEY, text: JSON.stringify(document) },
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

// Neither palette's muted colour, so text that ignores the Box cannot match it by chance.
const AUTHORED_MUTED = 'rgb(214, 204, 120)'
const PALETTE_MUTED = { light: 'rgb(86, 94, 107)', dark: 'rgb(169, 177, 189)' }

for (const theme of ['light', 'dark'] as const) {
  test(`in the ${theme} theme, HTML kit secondary text on a Box takes the muted colour its author sets, and a card or field keeps the palette's`, async ({
    page,
  }) => {
    const document = createDocument('Muted section', 'muted')
    const make = (type: string, key: string, props: Record<string, string>): ComponentNode => {
      const def = htmlKit.components.find((each) => each.type === type)
      const node = def && instantiate(def, document.root)
      if (!node) throw new Error('Could not create ' + type)
      node.key = key
      for (const [name, value] of Object.entries(props)) node.props[name] = prop(value)
      return node
    }
    document.root.children = [
      {
        key: 'section',
        type: 'Box',
        props: {},
        css: { any: 'color: ' + AUTHORED + '; --fsh-box-muted: ' + AUTHORED_MUTED },
        children: [
          make('Text', 'caption', { text: 'Doors open at nine.', variant: 'caption' }),
          make('TextField', 'field', {
            label: 'Name',
            helperText: 'As on your ticket.',
            placeholder: 'Ada Lovelace',
          }),
          {
            ...make('Card', 'card', { title: 'Details', subtitle: 'Read before you come' }),
            children: [make('Text', 'cardCaption', { text: 'On the card', variant: 'caption' })],
          },
        ],
      },
      {
        key: 'restyled',
        type: 'Box',
        props: {},
        css: { any: '--fsh-muted: ' + AUTHORED_MUTED },
        children: [make('Card', 'restyledCard', { title: 'Plan', subtitle: 'Bring a pen' })],
      },
    ]
    await page.emulateMedia({ colorScheme: theme })
    await page.addInitScript(
      ({ key, text }) => {
        localStorage.setItem(key, text)
        localStorage.setItem('willowforms.playground.kit', 'html')
      },
      { key: STORAGE_KEY, text: JSON.stringify(document) },
    )
    await page.goto('/')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()

    const section = page.locator('[data-fs-key="section"]')
    await expect(section.locator('[data-fs-key="caption"]')).toHaveCSS('color', AUTHORED_MUTED)
    await expect(section.getByText('As on your ticket.', { exact: true })).toHaveCSS(
      'color',
      AUTHORED_MUTED,
    )

    // A card and a field paint their own surface, so their secondary text keeps the palette's.
    await expect(section.getByText('Read before you come', { exact: true })).toHaveCSS(
      'color',
      PALETTE_MUTED[theme],
    )
    await expect(section.locator('[data-fs-key="cardCaption"]')).toHaveCSS(
      'color',
      PALETTE_MUTED[theme],
    )
    const placeholder = await section
      .getByRole('textbox', { name: 'Name' })
      .evaluate((input) => getComputedStyle(input, '::placeholder').color)
    expect(placeholder).toBe(PALETTE_MUTED[theme])

    // A section restyled through the token itself reaches its cards like any token override.
    await expect(
      page.locator('[data-fs-key="restyled"]').getByText('Bring a pen', { exact: true }),
    ).toHaveCSS('color', AUTHORED_MUTED)
  })
}
