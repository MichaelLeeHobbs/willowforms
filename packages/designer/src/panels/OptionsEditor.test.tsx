/** @vitest-environment jsdom */

import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { createDocument, prop } from '@willowforms/core'
import type { JsonValue, Kit, PropValue } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'
import { OptionsEditor } from './OptionsEditor.js'

function Box({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const rendererKit: RendererKit = { id: 'choices', renderers: { Screen: Box, Field: Box } }

const kit: Kit = {
  id: 'choices',
  label: 'Choices',
  components: [
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: {},
      props: [{ name: 'options', label: 'Choices', editor: 'options' }],
      events: [],
    },
  ],
}

function open(value: PropValue): () => PropValue | undefined {
  let current = createDocument('Choices', 'choices')
  current.root.children = [
    {
      key: 'plan',
      type: 'Field',
      props: { options: value },
      schema: { type: 'string', validations: [] },
    },
  ]
  const view = render(
    <Designer
      initialDocument={current}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(next) => {
        current = next
      }}
    />,
  )
  fireEvent.click(view.container.querySelector('[data-fs-key="plan"]')!)
  return () => current.root.children?.[0]?.props['options']
}

const change = (control: HTMLElement, value: string): void => {
  fireEvent.change(control, { target: { value } })
  fireEvent.blur(control)
}
const row = (at: number): HTMLElement => screen.getByRole('group', { name: 'Option ' + String(at) })
const press = (name: string): void => {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('the choices editor', () => {
  it('CONF-OPT-02: adds a choice with a label, and with a value no other choice has', () => {
    const taken = [
      { label: 'Three', value: 'option3' },
      { label: 'Three again', value: 'option3_' },
    ]
    const saved = open(prop(taken))

    press('+ Add option')
    press('+ Add option')

    const now = saved()
    const added = (now?.kind === 'static' ? now.value : []) as { label: string; value: JsonValue }[]
    expect(added.slice(0, 2)).toEqual(taken)
    expect(added.slice(2).map((option) => option.label)).toEqual(['Option 3', 'Option 4'])
    expect(new Set(added.map((option) => option.value)).size).toBe(4)
  })

  it('CONF-OPT-02: adds the first choice to an empty list', () => {
    const saved = open(prop([]))

    press('+ Add option')

    expect(saved()).toEqual(prop([{ label: 'Option 1', value: 'option1' }]))
  })

  it('CONF-OPT-04: moves a choice one place up or down, and stops at the ends', () => {
    const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((label) => ({ label, value: label }))
    const saved = open(prop([a!, b!, c!, d!]))

    press('Move option 4 up')
    expect(saved()).toEqual(prop([a!, b!, d!, c!]))
    press('Move option 1 down')
    expect(saved()).toEqual(prop([b!, a!, d!, c!]))

    expect(screen.getByRole('button', { name: 'Move option 1 up' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(screen.getByRole('button', { name: 'Move option 4 down' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it.each([
    ['Text', 'plain words', 'plain words'],
    ['Text', '12', '12'],
    ['Number', '12', 12],
    ['Yes / No', 'true', true],
    ['Yes / No', 'false', false],
    ['Empty', undefined, null],
  ])('CONF-OPT-06: saves a value given as %s %s with that JSON type', (type, typed, stored) => {
    const from = type === 'Text' ? 7 : 'seven'
    const saved = open(prop([{ label: 'Seven', value: from }]))
    const types = within(row(1)).getByLabelText<HTMLSelectElement>('Value type')
    const option = [...types.options].find((each) => each.textContent === type)
    if (!option) throw new Error('no value type ' + type)

    change(types, option.value)
    const takesOne = within(row(1)).queryByLabelText('Value') !== null
    expect(takesOne).toBe(typed !== undefined)
    if (typed !== undefined) {
      // Away first, so that an answer the type starts with is chosen rather than left.
      if (type === 'Yes / No') change(within(row(1)).getByLabelText('Value'), String(!stored))
      change(within(row(1)).getByLabelText('Value'), typed)
    }

    expect(saved()).toEqual(prop([{ label: 'Seven', value: stored }]))
  })

  it('CONF-OPT-07: keeps the other fields of a choice whose label or value changes', () => {
    const extra = { labelKey: 'plan_free', disabled: true, meta: { rank: 1 } }
    const other = { label: 'Paid', value: 'paid', disabled: false }
    const saved = open(prop([{ label: 'Free', value: 'free', ...extra }, other]))

    change(within(row(1)).getByLabelText('Label'), 'No cost')
    expect(saved()).toEqual(prop([{ label: 'No cost', value: 'free', ...extra }, other]))
    change(within(row(1)).getByLabelText('Value'), 'none')
    expect(saved()).toEqual(prop([{ label: 'No cost', value: 'none', ...extra }, other]))
    change(within(row(1)).getByLabelText('Value type'), 'number')
    change(within(row(1)).getByLabelText('Value'), '4')
    expect(saved()).toEqual(prop([{ label: 'No cost', value: 4, ...extra }, other]))
  })

  it('CONF-OPT-08: edits choices bound to an expression as an expression', () => {
    const saved = open({ kind: 'computed', expression: 'context.plans' })
    const expression = screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^Choices/ })

    expect(expression.value).toBe('context.plans')
    expect(screen.queryByRole('group', { name: /^Option \d/ })).toBeNull()
    expect(screen.queryByRole('button', { name: '+ Add option' })).toBeNull()
    change(expression, 'context.offers')

    expect(saved()).toEqual({ kind: 'computed', expression: 'context.offers' })
  })
})

it('preserves distinct JSON types and extra fields when their displayed values collide', () => {
  const onChange = vi.fn()
  render(
    <OptionsEditor
      id="choices"
      labelledBy="choices-caption"
      value={[
        { label: 'Number', value: 0 },
        { label: 'Text', value: '0', disabled: true },
        { label: 'Empty', value: null },
      ]}
      onChange={onChange}
    />,
  )
  fireEvent.change(
    within(screen.getByRole('group', { name: 'Option 2' })).getByLabelText('Label'),
    { target: { value: 'Zero text' } },
  )
  expect(onChange).toHaveBeenLastCalledWith([
    { label: 'Number', value: 0 },
    { label: 'Zero text', value: '0', disabled: true },
    { label: 'Empty', value: null },
  ])
})
