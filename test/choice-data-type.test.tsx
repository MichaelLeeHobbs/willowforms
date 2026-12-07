// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createDocument,
  dataKeyOf,
  indexKit,
  instantiate,
  prop,
  validateForm,
} from '@willowforms/core'
import type { FormDocument, JsonValue, Kit } from '@willowforms/core'
import type { RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import { Designer } from '../packages/designer/src/Designer.js'

const kits: [Kit, RendererKit][] = [
  [htmlKit, htmlRendererKit],
  [muiKit, muiRendererKit],
]

interface Form {
  setNumber: (at: number, value: string) => void
  key: string
  document: () => FormDocument
}

function open(kit: Kit, rendererKit: RendererKit, type: string, options: JsonValue): Form {
  const document = createDocument('Choices', 'choices')
  const node = instantiate(indexKit(kit).get(type)!, document.root)!
  document.root.children = [{ ...node, props: { ...node.props, options: prop(options) } }]
  let latest: FormDocument = document
  const view = render(
    <Designer
      initialDocument={document}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(next) => {
        latest = next
      }}
    />,
  )
  fireEvent.click(view.container.querySelector(`[data-fs-key="${node.key}"]`)!)
  const editor = within(
    within(screen.getByRole('complementary', { name: 'Component properties' })).getByRole('group', {
      name: 'Options',
    }),
  )
  const setNumber = (at: number, value: string): void => {
    const row = within(editor.getByRole('group', { name: `Option ${at}` }))
    fireEvent.change(row.getByLabelText('Value type'), { target: { value: 'number' } })
    const input = row.getByLabelText('Value')
    fireEvent.change(input, { target: { value } })
    fireEvent.blur(input)
  }
  return { setNumber, key: dataKeyOf(node), document: () => latest }
}

for (const [kit, rendererKit] of kits) {
  describe(`${kit.id} choice data type`, () => {
    for (const type of ['Select', 'RadioGroup']) {
      it(`CONF-OPT-09: a ${type} whose options become numbers accepts a chosen number`, () => {
        const form = open(kit, rendererKit, type, [
          { label: 'One', value: 'one' },
          { label: 'Two', value: 'two' },
        ])
        form.setNumber(1, '1')
        form.setNumber(2, '2')
        const root = form.document().root
        expect(root.children![0]!.props['options']).toEqual(
          prop([
            { label: 'One', value: 1 },
            { label: 'Two', value: 2 },
          ]),
        )
        expect(validateForm(root, { [form.key]: 2 })).toEqual({})

        fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
        expect(form.document().root.children![0]!.schema?.type).toBe('string')
      })
    }

    it('leaves the data type alone when the options mix types', () => {
      const form = open(kit, rendererKit, 'Select', [
        { label: 'One', value: 'one' },
        { label: 'Two', value: 'two' },
      ])
      form.setNumber(1, '1')
      expect(form.document().root.children![0]!.schema?.type).toBe('string')
    })
  })
}
