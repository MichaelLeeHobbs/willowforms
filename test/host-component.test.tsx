/** @vitest-environment jsdom */

// What a host adds to a standard kit, and what is left of a component the kit does not have.

import { fireEvent, render, screen, within } from '@testing-library/react'
import { createDocument, prop } from '@willowforms/core'
import type { ComponentDef, FormDocument, Kit } from '@willowforms/core'
import { groupKit } from '@willowforms/core/internal'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Designer } from '../packages/designer/src/Designer.js'

const KITS = [
  { name: 'kit-html', kit: htmlKit, renderers: htmlRendererKit },
  { name: 'kit-mui', kit: muiKit, renderers: muiRendererKit },
]

const RATING: ComponentDef = {
  type: 'Rating',
  label: 'Star rating',
  group: 'custom',
  dataBound: true,
  dataType: 'number',
  defaultProps: { most: 5 },
  props: [{ name: 'most', label: 'Most stars', editor: 'number' }],
  events: [],
}

function Rating({ props, nodeProps }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{'☆'.repeat(Number(props['most']))}</div>
}

describe.each(KITS)('$name', ({ kit, renderers }) => {
  const extended: Kit = { ...kit, components: [...kit.components, RATING] }
  const extendedRenderers: RendererKit = {
    ...renderers,
    renderers: { ...renderers.renderers, Rating },
  }

  it('KIT-CUST-01: offers, draws and edits a component the host defines', () => {
    const { container } = render(
      <Designer
        initialDocument={createDocument('Review', 'review')}
        kit={extended}
        rendererKit={extendedRenderers}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Star rating' }))
    const stars = (): string | null | undefined =>
      container.querySelector('[data-fs-type="Rating"]')?.textContent
    expect(stars()).toBe('☆☆☆☆☆')

    const properties = screen.getByRole('complementary', { name: 'Component properties' })
    const most = within(properties).getByRole('spinbutton', { name: /^Most stars/ })
    fireEvent.change(most, { target: { value: '3' } })
    fireEvent.blur(most)
    expect(stars()).toBe('☆☆☆')
  })

  it('KIT-CUST-08: leaves the Custom group to the components a host adds', () => {
    const custom = (of: Kit): string[] | undefined =>
      groupKit(of)
        .find(({ group }) => group === 'custom')
        ?.components.map(({ type }) => type)

    expect(custom(kit)).toBeUndefined()
    expect(custom(extended)).toEqual(['Rating'])
  })

  describe('with a component selected that the kit does not have', () => {
    const open = (): { properties: HTMLElement; saved: () => FormDocument } => {
      const document = createDocument('Review', 'review')
      document.root.children = [
        {
          key: 'stars',
          dataKey: 'score',
          type: 'Rating',
          props: { most: prop(5) },
          schema: { type: 'number', validations: [] },
        },
        {
          key: 'name',
          type: 'TextField',
          props: { label: prop('Name') },
          schema: { type: 'string', validations: [] },
        },
      ]
      const onSave = vi.fn<(document: FormDocument) => void>()
      render(
        <Designer initialDocument={document} kit={kit} rendererKit={renderers} onSave={onSave} />,
      )
      fireEvent.click(screen.getByRole('tab', { name: 'Tree' }))
      fireEvent.click(screen.getByRole('treeitem', { name: /stars/ }))
      return {
        properties: screen.getByRole('complementary', { name: 'Component properties' }),
        saved: () => {
          fireEvent.click(screen.getByRole('button', { name: 'Save' }))
          return onSave.mock.lastCall![0]
        },
      }
    }

    it('KIT-CUST-09: says so, naming its type', () => {
      const { properties } = open()

      expect(within(properties).getByText('Type Rating is not in the active kit.')).toBeTruthy()

      fireEvent.click(screen.getByRole('treeitem', { name: /name/ }))
      expect(within(properties).queryByText(/is not in the active kit/)).toBeNull()
    })

    it('KIT-CUST-10: still edits its key, answer name and visibility condition', () => {
      const { properties, saved } = open()
      const rewrite = (name: string, before: string, after: string): void => {
        const box = within(properties).getByRole<HTMLInputElement>('textbox', { name })
        expect(box.value).toBe(before)
        fireEvent.change(box, { target: { value: after } })
        fireEvent.blur(box)
      }

      rewrite('Key', 'stars', 'rating')
      rewrite('Data key', 'score', 'marks')
      fireEvent.change(within(properties).getByRole('combobox', { name: 'Show when' }), {
        target: { value: 'condition' },
      })

      expect(saved().root.children?.[0]).toMatchObject({
        key: 'rating',
        dataKey: 'marks',
        type: 'Rating',
        renderWhen: {
          kind: 'condition',
          condition: { op: 'notEmpty', value: { kind: 'ref', dataKey: 'name' } },
        },
      })
    })
  })
})
