import { describe, expect, it } from 'vitest'

import { optionItemsOf, optionsWithItems, selectedOption } from './options.js'
import { optionEntry, optionValue } from './json.js'
import type { ComponentNode, JsonValue } from './types.js'

describe('selectedOption', () => {
  const options: JsonValue[] = [
    { label: 'A', value: { a: 1 } },
    { label: 'B', value: { b: 2 } },
    { label: 'C', value: [3] },
  ]
  const rendered = options.map((option, index) => optionEntry(option, index, options).value)

  it('selects the object or array option an answer came from, matched by content', () => {
    expect(selectedOption(options, { b: 2 })).toBe(rendered[1])
    expect(selectedOption(options, [3])).toBe(rendered[2])
    expect(selectedOption(options, { c: 9 })).toBe('')
  })

  it('does not select an object option for a scalar answer spelled like its position', () => {
    expect(rendered[1]).toBe('1')
    expect(selectedOption(options, '1')).toBe('')
    expect(selectedOption(options, 1)).toBe('')
  })

  it('keeps a scalar answer that names no option, as a Radio item answers', () => {
    expect(selectedOption(options, 'item')).toBe('item')
  })

  it('selects a scalar option by its spelling', () => {
    const scalars: JsonValue[] = [
      { label: 'One', value: 1 },
      { label: 'Yes', value: true },
    ]
    expect(selectedOption(scalars, 1)).toBe('1')
    expect(selectedOption(scalars, true)).toBe('true')
    expect(selectedOption(scalars, undefined)).toBe('')
  })
})

describe('CAT-CHO-06: selectedOption, for options that would be spelled alike', () => {
  const answers: JsonValue[] = [1, '1', true, 'true', null, '']
  const options = answers.map((value) => ({ label: JSON.stringify(value), value }))
  const rendered = options.map((option, index) => optionEntry(option, index, options).value)

  it('selects the option holding the answer, whatever its type, and no other', () => {
    expect(new Set(rendered).size).toBe(answers.length)
    expect(answers.map((answer) => selectedOption(options, answer))).toEqual(rendered)
  })

  it('selects nothing for a question nobody answered, even where an option holds null or blank text', () => {
    expect(selectedOption(options, undefined)).toBe('')
    expect(rendered).not.toContain('')
  })

  it('selects nothing for a cleared answer no option holds', () => {
    const none = [{ label: 'Blank', value: '' }]

    expect(selectedOption(none, null)).toBe('')
    expect(selectedOption([{ label: 'None', value: null }], '')).toBe('')
  })

  it('does not select an option for an answer spelled like its position', () => {
    expect(selectedOption([{ label: 'None', value: null }], '0')).toBe('')
    expect(selectedOption([{ label: 'None', value: null }], 0)).toBe('')
  })
})

describe('optionItemsOf', () => {
  const item = (key: string): ComponentNode => ({ key, type: 'RadioItem', props: {} })

  it('finds Radio items at any depth, but not other components or a nested group', () => {
    const group: ComponentNode = {
      key: 'group',
      type: 'RadioGroup',
      props: {},
      children: [
        item('direct'),
        { key: 'meter', type: 'Progress', props: { value: { kind: 'static', value: 50 } } },
        { key: 'box', type: 'Box', props: {}, children: [item('nested')] },
        { key: 'inner', type: 'RadioGroup', props: {}, children: [item('inner-item')] },
        item('last'),
      ],
    }
    expect(optionItemsOf(group).map((node) => node.key)).toEqual(['direct', 'nested', 'last'])
  })
})

describe('optionsWithItems', () => {
  const item = (key: string, value: unknown): ComponentNode =>
    ({ key, type: 'RadioItem', props: { value } }) as ComponentNode
  const group = (...children: ComponentNode[]): ComponentNode => ({
    key: 'group',
    type: 'RadioGroup',
    props: {},
    children,
  })
  const options: JsonValue[] = [{ label: 'A' }, { label: 'B', value: { b: 2 } }]

  it('moves an option rendered by position past an item spelled like it', () => {
    const listed = optionsWithItems(group(item('one', { kind: 'static', value: '1' })), options)

    expect(optionEntry(options[1], 1, listed).value).not.toBe('1')
    expect(optionValue(listed, '1')).toBe('1')
    expect(selectedOption(listed, '1')).toBe('1')
    expect(selectedOption(listed, { b: 2 })).toBe(optionEntry(options[1], 1, listed).value)
  })

  it('shows a text answer saved for an item spelled like an option of another type', () => {
    const numbered: JsonValue[] = [{ label: 'One', value: 1 }, true]
    const node = group(
      item('one', { kind: 'static', value: '1' }),
      item('yes', { kind: 'static', value: 'true' }),
    )
    const listed = optionsWithItems(node, numbered)

    expect(listed).toBe(numbered)
    expect(selectedOption(listed, '1')).toBe('1')
    expect(selectedOption(listed, 'true')).toBe('true')
  })

  it('is the list itself when no item has a static, non-empty value', () => {
    const node = group(
      item('computed', { kind: 'computed', expression: 'x' }),
      item('empty', { kind: 'static', value: '' }),
      item('missing', undefined),
    )
    expect(optionsWithItems(node, options)).toBe(options)
  })
})
