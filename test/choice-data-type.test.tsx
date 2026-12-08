// @vitest-environment jsdom
import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createDocument,
  dataKeyOf,
  findNode,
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
import { useDesigner } from '../packages/designer/src/store.js'
import type { DesignerApi } from '../packages/designer/src/store.js'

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

describe("CONF-OPT-09: a Radio item edit re-derives its group's data type", () => {
  const definitions = indexKit(htmlKit)

  function group(
    document: FormDocument,
    options: JsonValue,
    type: FieldSchema['type'],
    items: string[],
  ): string {
    const node = instantiate(definitions.get('RadioGroup')!, document.root)!
    document.root.children = [
      ...(document.root.children ?? []),
      {
        ...node,
        props: { ...node.props, options: prop(options) },
        schema: { ...node.schema!, type },
        children: items.map((value) => ({
          key: node.key + '_' + value,
          type: 'RadioItem',
          props: { label: prop(value), value: prop(value) },
        })),
      },
    ]
    return node.key
  }

  function open(document: FormDocument): {
    api: () => DesignerApi
    typeOf: (key: string) => FieldSchema['type'] | undefined
    items: (key: string) => string[] | undefined
  } {
    const { result } = renderHook(() => useDesigner(document))
    return {
      api: () => result.current,
      typeOf: (key: string) => findNode(result.current.document.root, key)?.schema?.type,
      items: (key: string) =>
        findNode(result.current.document.root, key)?.children?.map((child) => child.key),
    }
  }

  it('adding one to a group with no choices makes the group text, in one undo step', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, [], 'number', [])
    const form = open(document)

    act(() => {
      form.api().addComponent(definitions.get('RadioItem')!, radios)
    })
    expect(form.items(radios)).toHaveLength(1)
    expect(form.typeOf(radios)).toBe('string')

    act(() => form.api().undo())
    expect(form.items(radios)).toEqual([])
    expect(form.typeOf(radios)).toBe('number')
  })

  it('removing the one text item leaves the number options to decide, in one undo step', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'string', ['a'])
    const form = open(document)

    act(() => form.api().removeComponent(radios + '_a'))
    expect(form.typeOf(radios)).toBe('number')
    expect(validateForm(form.api().document.root, { [radios]: 2 })).toEqual({})

    act(() => form.api().undo())
    expect(form.items(radios)).toEqual([radios + '_a'])
    expect(form.typeOf(radios)).toBe('string')
  })

  it('changing its value replaces a type chosen on the Rules tab, in one undo step', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, [], 'number', ['a'])
    const form = open(document)

    act(() => form.api().setProp(radios + '_a', 'value', prop('b')))
    expect(form.typeOf(radios)).toBe('string')
    expect(validateForm(form.api().document.root, { [radios]: 'b' })).toEqual({})

    act(() => form.api().undo())
    expect(findNode(form.api().document.root, radios + '_a')?.props['value']).toEqual(prop('a'))
    expect(form.typeOf(radios)).toBe('number')
  })

  it('moving one re-derives the group it left and the group it joined', () => {
    const document = createDocument('Choices', 'choices')
    const from = group(document, numbers, 'string', ['a'])
    const to = group(document, [], 'number', [])
    const form = open(document)

    act(() => {
      form.api().moveComponent(from + '_a', to)
    })
    expect(form.items(to)).toEqual([from + '_a'])
    expect(form.typeOf(from)).toBe('number')
    expect(form.typeOf(to)).toBe('string')
  })
})
