import { describe, expect, it } from 'vitest'

import { optionItemsOf, selectedOption } from './options.js'
import { optionEntry } from './json.js'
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
