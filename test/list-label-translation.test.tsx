/** @vitest-environment jsdom */

import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDocument, instantiate, prop } from '@willowforms/core'
import type { ComponentNode, FormData, JsonValue, Kit } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import type { RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

const KITS = [
  { id: htmlKit.id, kit: htmlKit, renderers: htmlRendererKit },
  { id: muiKit.id, kit: muiKit, renderers: muiRendererKit },
]

const COLOURS: JsonValue = [
  { label: 'Red', value: 'red', labelKey: 'colour_red' },
  { label: 'Blue', value: 'blue', labelKey: 'colour_blue' },
  { label: 'Green', value: 'green' },
]

/** `colour_blue` is missing on purpose: an entry without a translation keeps its label. */
const FRENCH = { colour_red: 'Rouge', crumb_home: 'Accueil' }

function draw(renderers: RendererKit, node: ComponentNode, data: FormData): HTMLElement {
  const document = createDocument('Lists', 'lists')
  document.root.children = [node]
  document.languages.push({ code: 'fr', name: 'Français', bidi: 'ltr' })
  document.translations['fr'] = FRENCH
  const { container } = render(
    <FormRenderer
      document={document}
      rendererKit={renderers}
      language="fr"
      data={data}
      onChange={() => undefined}
    />,
  )
  return container
}

function made(kit: Kit, type: string, props: Record<string, JsonValue>): ComponentNode {
  const def = kit.components.find((each) => each.type === type)
  const node = def && instantiate(def, createDocument('x', 'x').root)
  if (!node) throw new Error(kit.id + ' cannot make a ' + type)
  node.key = 'target'
  node.dataKey = 'colour'
  for (const [name, value] of Object.entries(props)) node.props[name] = prop(value)
  return node
}

describe.each(KITS)('$id', ({ kit, renderers }) => {
  it(`LOC-TRN-02: ${kit.id} shows a Select choice in the form's language`, () => {
    const select = made(kit, 'Select', { label: 'Colour', options: COLOURS })
    const chosen = (value: string): string => {
      const container = draw(renderers, select, { colour: value })
      const combobox = container.querySelector('[role="combobox"]')
      const text = combobox
        ? combobox.textContent
        : container.querySelector('select')?.selectedOptions[0]?.textContent
      container.remove()
      return text ?? ''
    }

    expect(chosen('red')).toBe('Rouge')
    expect(chosen('blue')).toBe('Blue')
    expect(chosen('green')).toBe('Green')
  })

  it(`LOC-TRN-02: ${kit.id} shows a Radio group choice in the form's language`, () => {
    const group = made(kit, 'RadioGroup', { label: 'Colour', options: COLOURS })
    const container = draw(renderers, group, {})
    const form = within(container)

    expect(form.getByRole('radio', { name: 'Rouge' })).toBeTruthy()
    expect(form.getByRole('radio', { name: 'Blue' })).toBeTruthy()
    expect(form.queryByRole('radio', { name: 'Red' })).toBeNull()
  })

  it(`${kit.id} keeps the label of a choice keyed by a built-in object property`, () => {
    const group = made(kit, 'RadioGroup', {
      label: 'Colour',
      options: [
        { label: 'Red', value: 'red', labelKey: 'toString' },
        { label: 'Blue', value: 'blue', labelKey: '__proto__' },
      ],
    })
    const form = within(draw(renderers, group, {}))

    expect(form.getByRole('radio', { name: 'Red' })).toBeTruthy()
    expect(form.getByRole('radio', { name: 'Blue' })).toBeTruthy()
  })

  it(`LOC-TRN-01: ${kit.id} shows a breadcrumb link in the form's language`, () => {
    const crumbs = made(kit, 'Breadcrumbs', {
      items: [
        { label: 'Home', href: 'https://example.com', labelKey: 'crumb_home' },
        { label: 'Profile' },
      ],
    })
    const container = draw(renderers, crumbs, {})

    expect(within(container).getByRole('link', { name: 'Accueil' })).toBeTruthy()
    expect(container.textContent).toContain('Profile')
    expect(container.textContent).not.toContain('Home')
  })

  it(`LOC-TRN-01: ${kit.id} draws every crumb of a long trail, so no library word replaces them`, () => {
    const items = Array.from({ length: 10 }, (_, at) => ({
      label: 'Étape ' + String(at + 1),
      href: 'https://example.com/' + String(at + 1),
    }))
    const form = within(draw(renderers, made(kit, 'Breadcrumbs', { items }), {}))

    expect(form.getAllByRole('link')).toHaveLength(9)
    expect(form.getByText('Étape 10')).toBeTruthy()
    expect(form.queryByRole('button')).toBeNull()
  })
})
