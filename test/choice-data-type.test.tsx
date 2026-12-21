// @vitest-environment jsdom
import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createDocument,
  dataKeyOf,
  findNode,
  indexKit,
  instantiate,
  isRecord,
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
  setValue: (at: number, type: 'string' | 'number' | 'boolean', value: string) => void
  remove: (at: number) => void
  undo: () => void
  redo: () => void
  /** Opens the Rules tab, leaving the options editor, and reads what describes the Data type. */
  typeNote: () => string
  key: string
  root: () => ComponentNode
  node: () => ComponentNode
}

interface Setup {
  type: string
  options: JsonValue
  schemaType?: FieldSchema['type']
  items?: string[]
  /** Built from the kit's definitions; replaces `items`. */
  children?: (definitions: ReturnType<typeof indexKit>, root: ComponentNode) => ComponentNode[]
}

function open(kit: Kit, rendererKit: RendererKit, setup: Setup): Form {
  const definitions = indexKit(kit)
  const document = createDocument('Choices', 'choices')
  const node = instantiate(definitions.get(setup.type)!, document.root)!
  const items =
    setup.children?.(definitions, document.root) ??
    (setup.items ?? []).map((value): ComponentNode => ({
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
  const inspector = within(screen.getByRole('complementary', { name: 'Component properties' }))
  const editor = within(inspector.getByRole('group', { name: /^Options/ }))
  const toolbar = within(view.container.querySelector<HTMLElement>('.fs-toolbar')!)
  const setValue: Form['setValue'] = (at, type, value) => {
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
    typeNote: () => {
      fireEvent.click(inspector.getByRole('tab', { name: 'Rules' }))
      const ids = inspector.getByLabelText('Data type').getAttribute('aria-describedby') ?? ''
      return ids
        .split(' ')
        .filter(Boolean)
        .map((id) => window.document.getElementById(id)?.textContent ?? '')
        .join(' ')
    },
    key: dataKeyOf(node),
    root: () => latest.root,
    node: () => latest.root.children![0]!,
  }
}

const words = [
  { label: 'One', value: 'one' },
  { label: 'Two', value: 'two' },
]
const yesNo = [
  { label: 'One', value: true },
  { label: 'Two', value: false },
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

    it.each([
      ['string', 'number', ['1', '2'], 2],
      ['string', 'boolean', ['true', 'false'], false],
      ['number', 'string', ['one', 'two'], 'two'],
      ['number', 'boolean', ['true', 'false'], false],
      ['boolean', 'string', ['one', 'two'], 'two'],
      ['boolean', 'number', ['1', '2'], 2],
    ] as const)(
      'CONF-OPT-09: a %s field becomes %s when every choice that is not empty does',
      (from, to, values, answer) => {
        const held = { string: words, number: numbers, boolean: yesNo }[from]
        const form = open(kit, rendererKit, {
          type: 'Select',
          options: [...held, { label: 'None', value: null }],
          schemaType: from,
        })
        form.setValue(1, to, values[0])
        expect(form.node().schema?.type, 'while the types are mixed').toBe(from)
        form.setValue(2, to, values[1])
        expect(form.node().schema?.type).toBe(to)
        expect(validateForm(form.root(), { [form.key]: answer })).toEqual({})
      },
    )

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

    it('CONF-OPT-09, CONF-OPT-10: a component carrying a value inside a Radio group is not a choice', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: words,
        children: (definitions, root) => {
          const progress = instantiate(definitions.get('Progress')!, root)!
          return [{ ...progress, props: { ...progress.props, value: prop(50) } }]
        },
      })
      form.setValue(1, 'number', '1')
      form.setValue(2, 'number', '2')
      expect(form.node().schema?.type).toBe('number')
      expect(validateForm(form.root(), { [form.key]: 1 })).toEqual({})
      expect(form.typeNote()).toBe('')
    })

    it('CONF-OPT-09, CONF-OPT-10: counts a Radio item inside a Box in the group as a choice', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: words,
        children: (definitions, root) => {
          const box = instantiate(definitions.get('Box')!, root)!
          return [
            {
              ...box,
              children: [
                {
                  key: 'nested_a',
                  type: 'RadioItem',
                  props: { label: prop('a'), value: prop('a') },
                },
              ],
            },
          ]
        },
      })
      form.setValue(1, 'number', '1')
      form.setValue(2, 'number', '2')
      expect(form.node().schema?.type).toBe('string')
      expect(validateForm(form.root(), { [form.key]: 'a' })).toEqual({})
      expect(form.typeNote()).toMatch(/mix text and number/)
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

    it('CONF-OPT-10, CONF-OPT-11: names the Radio item a number data type refuses when the choices mix types', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: numbers,
        schemaType: 'number',
        items: ['a'],
      })
      expect(validateForm(form.root(), { [form.key]: 'a' })).not.toEqual({})
      const note = form.typeNote()
      expect(note).toMatch(/mix text and number/)
      expect(note).toMatch(/number data type refuses “a”/)
    })

    it('CONF-OPT-10: reads a Radio item spelled like an object option position as its own text', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: [
          { label: 'A', value: { a: 1 } },
          { label: 'B', value: { b: 2 } },
        ],
        schemaType: 'object',
        items: ['1'],
      })
      expect(form.typeNote()).toMatch(/object data type refuses “1”/)
    })

    it('FILL-ANS-09: an options edit does not give an option the value of a Radio item spelled like its position', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: [{ label: 'A' }, { label: 'B' }],
        items: ['1'],
      })
      form.setValue(1, 'string', 'a')

      const options = form.node().props['options']
      const written =
        options?.kind === 'static' && Array.isArray(options.value)
          ? options.value.map((option) => (isRecord(option) ? option['value'] : undefined))
          : undefined
      expect(written?.[0]).toBe('a')
      expect(written?.[1]).toBeDefined()
      expect(written?.[1]).not.toBe('1')
    })

    it('CONF-OPT-10: names only the options the data type refuses after an edit mixes them', () => {
      const form = open(kit, rendererKit, {
        type: 'Select',
        options: numbers,
        schemaType: 'number',
      })
      form.setValue(1, 'string', 'one')
      expect(form.node().schema?.type).toBe('number')
      const note = form.typeNote()
      expect(note).toMatch(/refuses “one”:/)
      expect(note).not.toMatch(/\b2\b/)
    })

    it('CONF-OPT-10, CONF-OPT-11: names every choice a data type chosen on the Rules tab refuses', () => {
      const form = open(kit, rendererKit, { type: 'Select', options: words, schemaType: 'number' })
      const note = form.typeNote()
      expect(note).not.toMatch(/mix/)
      expect(note).toMatch(/refuses “one” and “two”/)
    })

    it('CONF-OPT-10: says nothing when the data type accepts every choice', () => {
      const form = open(kit, rendererKit, {
        type: 'RadioGroup',
        options: numbers,
        schemaType: 'number',
      })
      expect(form.typeNote()).toBe('')
      expect(screen.queryByText(/refuses/)).toBeNull()
    })
  })
}

describe("CONF-OPT-09: a Radio item edit re-derives its group's data type", () => {
  const definitions = indexKit(htmlKit)

  /** `options` undefined builds a group whose options were reset, which has none. */
  function group(
    document: FormDocument,
    options: JsonValue | undefined,
    type: FieldSchema['type'],
    items: string[],
  ): string {
    const node = instantiate(definitions.get('RadioGroup')!, document.root)!
    const { options: _defaulted, ...rest } = node.props
    document.root.children = [
      ...(document.root.children ?? []),
      {
        ...node,
        props: options === undefined ? rest : { ...rest, options: prop(options) },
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
    valueOf: (key: string) => unknown
  } {
    const { result } = renderHook(() => useDesigner(document))
    const node = (key: string): ComponentNode | undefined =>
      findNode(result.current.document.root, key)
    return {
      api: () => result.current,
      typeOf: (key) => node(key)?.schema?.type,
      items: (key) => node(key)?.children?.map((child) => child.key),
      valueOf: (key) => node(key)?.props['value'],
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

  it('duplicating one counts the copy in the same group', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, [], 'number', ['a'])
    const form = open(document)

    let copy: string | undefined
    act(() => {
      copy = form.api().duplicateComponent(radios + '_a')
    })
    expect(form.items(radios)).toEqual([radios + '_a', copy])
    expect(form.typeOf(radios)).toBe('string')
  })

  it('removing the one text item leaves the number options to decide, in one undo step', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'string', ['a'])
    const form = open(document)

    act(() => {
      form.api().removeComponent(radios + '_a')
    })
    expect(form.typeOf(radios)).toBe('number')
    expect(validateForm(form.api().document.root, { [radios]: 2 })).toEqual({})

    act(() => form.api().undo())
    expect(form.items(radios)).toEqual([radios + '_a'])
    expect(form.typeOf(radios)).toBe('string')
  })

  it('changing its value to an option value makes every choice a number, in one undo step', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'string', ['a'])
    const form = open(document)

    act(() => form.api().setProp(radios + '_a', 'value', prop('1')))
    expect(form.valueOf(radios + '_a')).toEqual(prop('1'))
    expect(form.typeOf(radios)).toBe('number')

    act(() => form.api().undo())
    expect(form.valueOf(radios + '_a')).toEqual(prop('a'))
    expect(form.typeOf(radios)).toBe('string')
  })

  it('clearing its value drops it from the choices', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'string', ['a'])
    const form = open(document)

    act(() => form.api().setProp(radios + '_a', 'value', undefined))
    expect(form.typeOf(radios)).toBe('number')
  })

  it('changing one under a group whose options were reset makes it text', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, undefined, 'number', ['a'])
    const form = open(document)

    act(() => form.api().setProp(radios + '_a', 'value', prop('b')))
    expect(form.typeOf(radios)).toBe('string')
    expect(validateForm(form.api().document.root, { [radios]: 'b' })).toEqual({})
  })

  it('moving one re-derives the group it left and the group it joined, in one undo step', () => {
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

    act(() => form.api().undo())
    expect(form.items(from)).toEqual([from + '_a'])
    expect(form.typeOf(from)).toBe('string')
    expect(form.typeOf(to)).toBe('number')
  })

  function boxIn(document: FormDocument, groupKey: string, items: string[]): string {
    const group = document.root.children!.find((child) => child.key === groupKey)!
    const box = instantiate(definitions.get('Box')!, document.root)!
    group.children = [
      ...(group.children ?? []),
      {
        ...box,
        children: items.map((value) => ({
          key: box.key + '_' + value,
          type: 'RadioItem',
          props: { label: prop(value), value: prop(value) },
        })),
      },
    ]
    return box.key
  }

  it('adding one inside a Box in the group re-derives the group', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, [], 'number', [])
    const box = boxIn(document, radios, [])
    const form = open(document)

    act(() => {
      form.api().addComponent(definitions.get('RadioItem')!, box)
    })
    expect(form.items(box)).toHaveLength(1)
    expect(form.typeOf(radios)).toBe('string')
  })

  it('moving a Box holding one out of the group re-derives the group it left', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'string', [])
    const box = boxIn(document, radios, ['a'])
    const form = open(document)

    act(() => {
      form.api().moveComponent(box, document.root.key)
    })
    expect(form.items(radios)).toEqual([])
    expect(form.typeOf(radios)).toBe('number')
  })

  it('changing the value of one inside a Box re-derives the group', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'string', [])
    const box = boxIn(document, radios, ['a'])
    const form = open(document)

    act(() => form.api().setProp(box + '_a', 'value', prop('1')))
    expect(form.typeOf(radios)).toBe('number')
  })

  it('a Radio item in a nested Radio group is not a choice of the outer one', () => {
    const document = createDocument('Choices', 'choices')
    const outer = group(document, numbers, 'string', [])
    const inner = group(document, [], 'string', ['x'])
    const innerNode = document.root.children!.find((child) => child.key === inner)!
    document.root.children = document.root.children!.filter((child) => child.key !== inner)
    document.root.children.find((child) => child.key === outer)!.children = [innerNode]
    const form = open(document)

    act(() => form.api().setOptions(outer, 'options', prop(numbers)))
    expect(form.typeOf(outer)).toBe('number')
    expect(form.typeOf(inner)).toBe('string')
  })

  it('resetting the options is an options edit, so the type follows the items', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'number', [])
    const form = open(document)

    act(() => form.api().setOptions(radios, 'options', undefined))
    expect(form.typeOf(radios)).toBe('string')
  })

  it('removes a node a host saved without props', () => {
    const document = createDocument('Choices', 'choices')
    const radios = group(document, numbers, 'number', [])
    const broken = { key: 'broken', type: 'RadioItem' } as unknown as ComponentNode
    document.root.children!.find((child) => child.key === radios)!.children = [broken]
    const form = open(document)

    act(() => {
      form.api().removeComponent('broken')
    })
    expect(form.items(radios)).toEqual([])
  })
})
