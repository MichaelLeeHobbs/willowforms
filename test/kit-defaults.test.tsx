/** @vitest-environment jsdom */

import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDocument, instantiate, prop } from '@willowforms/core'
import { FormRenderer } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'

const ZERO_WIDTH_SPACE = '\u200b'

for (const [kit, renderer] of [
  [htmlKit, htmlRendererKit],
  [muiKit, muiRendererKit],
] as const) {
  describe(kit.id + ' declared defaults', () => {
    it.each([
      { type: 'TextField', property: 'label', role: 'textbox', name: 'Label' },
      { type: 'Button', property: 'text', role: 'button', name: 'Submit' },
      { type: 'Heading', property: 'text', role: 'heading', name: 'Heading' },
    ])(
      'resetting $type $property restores its declared default',
      ({ type, property, role, name }) => {
        const document = createDocument('Defaults', 'defaults')
        const definition = kit.components.find((def) => def.type === type)
        if (!definition) throw new Error('Missing ' + type)
        const node = instantiate(definition, document.root)
        if (!node) throw new Error('Could not create ' + type)
        delete node.props[property]
        document.root.children = [node]
        const { container } = render(
          <FormRenderer
            document={document}
            rendererKit={renderer}
            data={{}}
            onChange={() => undefined}
          />,
        )
        expect(within(container).getByRole(role, { name })).toBeTruthy()
        expect(Object.hasOwn(node.props, property)).toBe(false)
      },
    )

    it('starts new headings at H2', () => {
      const definition = kit.components.find((def) => def.type === 'Heading')
      expect(definition?.defaultProps['level']).toBe('h2')
    })

    const EMPTIED = kit.components.flatMap(({ type, dataBound }) =>
      type === 'Heading' || type === 'Text' ? [[type, 'text']] : dataBound ? [[type, 'label']] : [],
    ) as [string, string][]

    it('KIT-OBL-27: has a heading, a text and questions to empty', () => {
      expect(EMPTIED.map(([type]) => type)).toEqual(
        expect.arrayContaining(['Heading', 'Text', 'TextField', 'Checkbox', 'RadioGroup']),
      )
    })

    it.each(EMPTIED)(
      'KIT-OBL-27: draws a %s whose %s is empty without its default',
      (type, name) => {
        const definition = kit.components.find((def) => def.type === type)!
        const words = definition.defaultProps[name] as string
        const document = createDocument('Defaults', 'defaults')
        const node = instantiate(definition, document.root)!
        const drawn = (value: string): string => {
          node.props[name] = prop(value)
          document.root.children = [node]
          const { container } = render(
            <FormRenderer
              document={document}
              rendererKit={renderer}
              data={{}}
              onChange={() => undefined}
            />,
          )
          // Material UI holds the place of an outline's label with a zero-width space.
          const { textContent } = container.querySelector(`[data-fs-type="${type}"]`)!
          return textContent.replaceAll(ZERO_WIDTH_SPACE, '')
        }

        expect(drawn(words)).toContain(words)
        // A list's Add button needs a name, so it has the answer's when the label is empty.
        const list = type === 'Repeater' ? (node.dataKey ?? node.key) : ''
        expect(drawn('')).toBe(drawn(words).replace(words, '').replaceAll(words, list))
      },
    )

    it.each(['', null])('preserves an explicit %j text override', (value) => {
      const document = createDocument('Defaults', 'defaults')
      document.root.children = [{ key: 'heading', type: 'Heading', props: { text: prop(value) } }]
      const { container } = render(
        <FormRenderer
          document={document}
          rendererKit={renderer}
          data={{}}
          onChange={() => undefined}
        />,
      )
      expect(within(container).getByRole('heading').textContent).toBe('')
    })
  })
}
