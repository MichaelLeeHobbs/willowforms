/** @vitest-environment jsdom */

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { prop } from '@willowforms/core'
import type {
  ActionRef,
  ComponentDef,
  ComponentNode,
  FieldSchema,
  FormDocument,
  JsonValue,
  Kit,
} from '@willowforms/core'

import { ActionFields } from './ActionFields.js'

const kit: Kit = { id: 'action-fields-test', label: 'Action fields test', components: [] }

function document(): FormDocument {
  return {
    version: '1',
    id: 'action-fields',
    name: 'Action fields',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        {
          key: 'addressList',
          dataKey: 'addresses',
          type: 'Repeater',
          props: {},
          schema: { type: 'array' },
          children: [
            {
              key: 'street',
              dataKey: 'line1',
              type: 'TextField',
              props: {},
              schema: { type: 'string' },
            },
          ],
        },
      ],
    },
    actions: {},
    languages: [{ code: 'en', name: 'English', bidi: 'ltr' }],
    defaultLanguage: 'en',
    translations: {},
    settings: {},
  }
}

const field = (key: string, label?: ComponentNode['props'][string]): ComponentNode => ({
  key,
  type: 'LongText',
  props: label ? { label } : {},
  schema: { type: 'string' },
})

function draw(
  children: ComponentNode[],
  params: { name: 'setValue' | 'clearValue' | 'focus'; address?: string; value?: JsonValue },
  definition: Partial<ComponentDef> = {},
  onChange: (next: ActionRef) => void = () => {},
): void {
  const base = document()
  const { name, ...rest } = params
  render(
    <ActionFields
      action={{ type: 'builtin', name, params: rest }}
      document={{
        ...base,
        translations: { en: { name_label: 'Full name' } },
        root: { ...base.root, children },
      }}
      kit={{
        ...kit,
        components: [
          {
            type: 'LongText',
            label: 'Long text',
            group: 'inputs',
            defaultProps: {},
            props: [],
            events: [],
            ...definition,
          },
        ],
      }}
      onChange={onChange}
    />,
  )
}

const offered = (label: string): (string | null)[] =>
  within(screen.getByLabelText(label))
    .getAllByRole('option')
    .slice(1)
    .map((option) => option.textContent)

describe('what the pickers call a field', () => {
  it.each(['setValue', 'clearValue'] as const)(
    'ACT-AUTH-06: names a %s target by its label, translated ones included, beside its address',
    (name) => {
      draw(
        [
          { ...field('textField', { kind: 'i18n', key: 'name_label' }), dataKey: 'fullName' },
          field('textField2'),
          { key: 'heading', type: 'LongText', props: { label: prop('No answer') } },
        ],
        { name },
      )
      expect(offered('Target field')).toEqual(['Full name — fullName', 'textField2'])
    },
  )

  it('shows only the address when two fields write it under different labels', () => {
    draw(
      [
        { ...field('home', prop('Home phone')), dataKey: 'phone' },
        { ...field('work', prop('Work phone')), dataKey: 'phone' },
      ],
      { name: 'setValue' },
    )
    expect(offered('Target field')).toEqual(['phone'])
  })

  it('ACT-AUTH-31: names a component to focus by its text, key and kind', () => {
    draw([field('textField', prop('Licence number')), field('textField2')], { name: 'focus' })
    expect(offered('Component to focus')).toEqual([
      'root · Screen',
      'Licence number — textField · Long text',
      'textField2 · Long text',
    ])
  })
})

describe('the inputs of an action', () => {
  it('ACT-AUTH-09: starts with no value when another target is picked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    draw(
      [field('first'), field('second')],
      { name: 'setValue', address: 'first', value: 'kept?' },
      {},
      onChange,
    )
    expect(screen.getByLabelText('Value')).toHaveProperty('value', 'kept?')
    await user.selectOptions(screen.getByLabelText('Target field'), 'second')

    expect(onChange.mock.calls).toEqual([
      [{ type: 'builtin', name: 'setValue', params: { address: 'second', value: null } }],
    ])
  })

  function edit(name: string, params: Record<string, JsonValue> = {}): () => ActionRef {
    let latest: ActionRef = { type: 'builtin', name, params }
    const Editor = (): ReactNode => {
      const [action, setAction] = useState(latest)
      latest = action
      return <ActionFields action={action} document={document()} kit={kit} onChange={setAction} />
    }
    render(<Editor />)
    return () => latest
  }

  it.each([
    ['announce', 'Message', 'message'],
    ['setContext', 'Website value name', 'path'],
    ['validate', 'Validation scope (optional)', 'scope'],
    ['emit', 'Event name', 'event'],
    ['halt', 'Reason (optional)', 'reason'],
  ])('ACT-AUTH-12: %s has one named %s', async (name, label, param) => {
    const user = userEvent.setup()
    const latest = edit(name)
    await user.type(screen.getByRole('textbox', { name: label }), 'saved{Enter}')
    expect(latest().params).toEqual({ [param]: 'saved' })
  })

  it.each([
    ['setContext', 'Value type', 'value'],
    ['emit', 'Payload type', 'payload'],
  ])(
    'ACT-AUTH-13: %s offers a %s, which starts a value of that type',
    async (name, label, param) => {
      const user = userEvent.setup()
      const latest = edit(name)
      const starts: [string, JsonValue][] = [
        ['Number', 0],
        ['Yes / No', false],
        ['List (JSON)', []],
        ['Group (JSON)', {}],
        ['Text', ''],
      ]
      for (const [type, value] of starts) {
        await user.selectOptions(screen.getByLabelText(label), type)
        expect(latest().params).toEqual({ [param]: value })
      }
    },
  )
})

describe('the value box', () => {
  it.each<[string, FieldSchema['type'], string]>([
    ['text', 'string', 'text'],
    ['a number', 'number', 'number'],
    ['a date', 'date', 'date'],
  ])('ACT-AUTH-07: for %s is an input of that type', (_what, type, input) => {
    draw([{ ...field('answer'), schema: { type } }], { name: 'setValue', address: 'answer' })
    expect(screen.getByLabelText('Value')).toHaveProperty('type', input)
  })

  it('ACT-AUTH-07: for true or false is Yes or No', () => {
    draw([{ ...field('answer'), schema: { type: 'boolean' } }], {
      name: 'setValue',
      address: 'answer',
    })
    expect(offered('Value')).toEqual(['Yes', 'No'])
  })

  it.each([
    [true, 'TEXTAREA'],
    [undefined, 'INPUT'],
  ])('ACT-AUTH-07: where the kit declares multiline %s, is a %s', (multiline, tag) => {
    draw(
      [field('note')],
      { name: 'setValue', address: 'note' },
      multiline === undefined ? {} : { multiline },
    )
    expect(screen.getByLabelText('Value').tagName).toBe(tag)
  })

  it.each<[string, ComponentNode['props'], boolean, string]>([
    ['on', { long: prop(true) }, false, 'TEXTAREA'],
    ['off', { long: prop(false) }, true, 'INPUT'],
    ['unset and on by default', {}, true, 'TEXTAREA'],
    ['unset and off by default', {}, false, 'INPUT'],
    ['computed', { long: { kind: 'computed', expression: 'a' } }, false, 'TEXTAREA'],
  ])(
    'ACT-AUTH-07: follows the switch the kit names when it is %s',
    (_what, props, byDefault, tag) => {
      draw(
        [{ ...field('note'), props }],
        { name: 'setValue', address: 'note' },
        { multiline: 'long', defaultProps: { long: byDefault } },
      )
      expect(screen.getByLabelText('Value').tagName).toBe(tag)
    },
  )
})

describe('the values offered for a field', () => {
  const items: ComponentNode[] = ['red', 'blue'].map((value) => ({
    key: value,
    type: 'RadioItem',
    props: { label: prop(value.toUpperCase()), value: prop(value) },
  }))

  it('ACT-AUTH-07: offers the choices of a group, whatever the kit calls its type', () => {
    draw([{ ...field('colour'), type: 'ChoiceList', children: items }], {
      name: 'setValue',
      address: 'colour',
    })
    expect(offered('Value')).toEqual(['RED', 'BLUE'])
  })

  it('takes a JSON list for a repeater, whatever choices its rows hold', () => {
    draw([{ ...field('orders'), type: 'Repeater', schema: { type: 'array' }, children: items }], {
      name: 'setValue',
      address: 'orders',
    })
    expect(screen.getByLabelText('Value (JSON)').tagName).toBe('TEXTAREA')
  })

  it('keeps the number box for a number answer in a multiline field', () => {
    draw(
      [{ ...field('age'), schema: { type: 'number' } }],
      { name: 'setValue', address: 'age' },
      { multiline: true },
    )
    expect(screen.getByLabelText('Value')).toHaveProperty('type', 'number')
  })

  it('names the kinds of value as the Rules tab names data types', () => {
    render(
      <ActionFields
        action={{ type: 'builtin', name: 'setContext', params: { path: 'ready', value: true } }}
        document={document()}
        kit={kit}
        onChange={() => {}}
      />,
    )
    const kinds = within(screen.getByLabelText('Value type')).getAllByRole('option')
    expect(kinds.map((kind) => kind.textContent)).toEqual([
      'Text',
      'Number',
      'Yes / No',
      'List (JSON)',
      'Group (JSON)',
    ])
    expect(offered('Value')).toEqual(['Yes', 'No'])
  })
})

describe('an Emit payload', () => {
  it('is left out of the action once cleared, rather than sent as null', async () => {
    const user = userEvent.setup()
    let latest: ActionRef | undefined
    render(
      <ActionFields
        action={{ type: 'builtin', name: 'emit', params: { event: 'ready', payload: 'go' } }}
        document={document()}
        kit={kit}
        onChange={(next) => {
          latest = next
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Clear payload' }))

    expect(latest?.params).toStrictEqual({ event: 'ready' })
  })
})

it('A11Y-KBD-18: Clear value moves focus to the value', async () => {
  function Fields(): ReactNode {
    const [action, setAction] = useState<ActionRef>({
      type: 'builtin',
      name: 'setContext',
      params: { path: 'theme', value: 'dark' },
    })
    return <ActionFields action={action} document={document()} kit={kit} onChange={setAction} />
  }
  const user = userEvent.setup()
  render(<Fields />)

  screen.getByRole('button', { name: 'Clear value' }).focus()
  await user.keyboard('{Enter}')

  expect(screen.queryByRole('button', { name: 'Clear value' })).toBeNull()
  expect(globalThis.document.activeElement).toBe(screen.getByLabelText('Value'))
})

describe('ActionFields error text', () => {
  it.each([
    ['above the range', '1000000000000000', 'Enter a valid number of at most 999999999999999.'],
    ['a fraction', '1.5', 'Enter a whole number.'],
    ['empty', '{Backspace}', 'Enter a whole number.'],
  ])('says what is wrong with a row number that is %s', async (_label, typed, message) => {
    const user = userEvent.setup()
    render(
      <ActionFields
        action={{ type: 'builtin', name: 'clearValue', params: { address: 'addresses[0].line1' } }}
        document={document()}
        kit={kit}
        onChange={() => {}}
      />,
    )
    const box = screen.getByLabelText('Row number')
    await user.clear(box)
    await user.type(box, typed)
    await user.tab()
    expect(screen.getByRole('alert').textContent).toBe(message)
  })

  it('uses product words for an invalid JSON object box', async () => {
    const user = userEvent.setup()
    render(
      <ActionFields
        action={{ type: 'builtin', name: 'emit', params: { event: 'ready', payload: { a: 1 } } }}
        document={document()}
        kit={kit}
        onChange={() => {}}
      />,
    )
    const box = screen.getByLabelText('Payload (JSON)')
    await user.clear(box)
    await user.type(box, '{{"a":}}')
    await user.tab()
    expect(screen.getByRole('alert').textContent).toBe('Enter a valid JSON object.')
  })
})
