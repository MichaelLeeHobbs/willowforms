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
import type { ComponentNode, FieldSchema, FormDocument, JsonValue, Kit } from '@willowforms/core'
import type { RendererKit } from '@willowforms/renderer'
import { htmlKit, htmlRendererKit } from '@willowforms/kit-html'
import { muiKit, muiRendererKit } from '@willowforms/kit-mui'
import { Designer } from '../packages/designer/src/Designer.js'

const kits: [Kit, RendererKit][] = [
  [htmlKit, htmlRendererKit],
  [muiKit, muiRendererKit],
]

interface Form {
  setValue: (at: number, type: 'string' | 'number', value: string) => void
  remove: (at: number) => void
  undo: () => void
  redo: () => void
  key: string
  root: () => ComponentNode
  node: () => ComponentNode
}

interface Setup {
  type: string
  options: JsonValue
  schemaType?: FieldSchema['type']
  items?: string[]
}

function open(kit: Kit, rendererKit: RendererKit, setup: Setup): Form {
  const definitions = indexKit(kit)
  const document = createDocument('Choices', 'choices')
  const node = instantiate(definitions.get(setup.type)!, document.root)!
  const items = (setup.items ?? []).map((value): ComponentNode => ({
    key: 'item_' + value,
    type: 'RadioItem',
    props: { label: prop(value), value: prop(value) },
  }))
  document.root.children = [
    {
      ...node,
      props: { ...node.props, options: prop(setup.options) },
      schema: { ...node.schema!, type: setup.schemaType ?? node.schema!.type },
      ...(items.length ? { children: items } : {}),
    },
  ]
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
  const toolbar = within(view.container.querySelector<HTMLElement>('.fs-toolbar')!)
  const setValue = (at: number, type: 'string' | 'number', value: string): void => {
    const row = within(editor.getByRole('group', { name: `Option ${at}` }))
    fireEvent.change(row.getByLabelText('Value type'), { target: { value: type } })
    const input = row.getByLabelText('Value')
    fireEvent.change(input, { target: { value } })
    fireEvent.blur(input)
  }
  return {
    setValue,
    remove: (at) => fireEvent.click(editor.getByRole('button', { name: `Remove option ${at}` })),
    undo: () => fireEvent.click(toolbar.getByRole('button', { name: 'Undo' })),
    redo: () => fireEvent.click(toolbar.getByRole('button', { name: 'Redo' })),
    key: dataKeyOf(node),
    root: () => latest.root,
    node: () => latest.root.children![0]!,
  }
}

const words = [
  { label: 'One', value: 'one' },
  { label: 'Two', value: 'two' },
]
const numbers = [
  { label: 'One', value: 1 },
  { label: 'Two', value: 2 },
]

for (const [kit, rendererKit] of kits) {
  describe(`${kit.id} choice data type`, () => {
    for (const type of ['Select', 'RadioGroup']) {
      it(`CONF-OPT-09: a ${type} whose options become numbers accepts a chosen number`, () => {
        const form = open(kit, rendererKit, { type, options: words })
        form.setValue(1, 'number', '1')
        form.setValue(2, 'number', '2')
        expect(form.node().props['options']).toEqual(prop(numbers))
        expect(validateForm(form.root(), { [form.key]: 2 })).toEqual({})
      })
    }

    it('CONF-OPT-09: undo and redo take the options and the data type together', () => {
      const form = open(kit, rendererKit, { type: 'Select', options: words })
      form.setValue(1, 'number', '1')
      form.setValue(2, 'number', '2')
      form.undo()
      expect(form.node().props['options']).toEqual(prop(words))
      expect(form.node().schema?.type).toBe('string')
      form.redo()
      expect(form.node().props['options']).toEqual(prop(numbers))
      expect(form.node().schema?.type).toBe('number')
    })

    it('CONF-OPT-09: an empty choice does not count against the shared type', () => {
      const form = open(kit, rendererKit, {
        type: 'Select',
        options: [...words, { label: 'None', value: null }],
      })
      form.setValue(1, 'number', '1')
      form.setValue(2, 'number', '2')
      expect(form.node().schema?.type).toBe('number')
    })

    it('CONF-OPT-09: leaves the data type alone when the options mix types', () => {
      const form = open(kit, rendererKit, {
        type: 'Select',
        options: numbers,
        schemaType: 'number',
      })
      form.setValue(1, 'string', 'one')
      expect(form.node().schema?.type).toBe('number')
    })

    it('CONF-OPT-09: leaves a data type that is not text, a number or yes/no alone', () => {
      const form = open(kit, rendererKit, { type: 'Select', options: words, schemaType: 'date' })
      form.setValue(1, 'number', '1')
      form.setValue(2, 'number', '2')
      expect(form.node().schema?.type).toBe('date')
    })

    it("CONF-OPT-09: counts a Radio group's items as its choices", () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: [{ label: 'One', value: 'one' }],
        items: ['a', 'b'],
      })
      form.setValue(1, 'number', '1')
      expect(form.node().schema?.type).toBe('string')
      expect(validateForm(form.root(), { [form.key]: 'a' })).toEqual({})
    })

    it('CONF-OPT-09: returns to text when the last option is removed', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: [{ label: 'One', value: 1 }],
        schemaType: 'number',
      })
      form.remove(1)
      expect(form.node().schema?.type).toBe('string')
    })
  })
}
