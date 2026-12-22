/** @vitest-environment jsdom */

import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { createDocument, prop } from '@willowforms/core'
import type { ComponentNode, FormDocument, Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Box({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const rendererKit: RendererKit = { id: 'drafts', renderers: { Screen: Box, Field: Box } }

const kit: Kit = {
  id: 'drafts',
  label: 'Drafts',
  components: [
    {
      type: 'Field',
      label: 'Field',
      group: 'inputs',
      dataBound: true,
      dataType: 'string',
      defaultProps: { extra: { a: 1 } },
      props: [
        { name: 'extra', label: 'Extra', editor: 'json' },
        { name: 'tint', label: 'Tint', editor: 'color' },
        { name: 'options', label: 'Choices', editor: 'options' },
      ],
      events: ['onClick'],
    },
  ],
}

const field = (): ComponentNode => ({
  key: 'plan',
  type: 'Field',
  props: {
    tint: prop('red'),
    options: prop([
      { label: 'A', value: { id: 1 } },
      { label: 'B', value: 2 },
    ]),
  },
  css: { any: 'font-size: 12px' },
  events: { onClick: [{ type: 'builtin', name: 'emit', params: { event: 'go' } }] },
  renderWhen: {
    kind: 'condition',
    condition: { op: 'truthy', value: { kind: 'context', path: 'user.role' } },
  },
  schema: { type: 'string', validations: [] },
})

function open(tab: string, node: ComponentNode = field()): { latest: () => FormDocument } {
  let current = createDocument('Drafts', 'drafts')
  current.root.children = [node]
  current.actions = { prepare: { name: 'prepare', body: '', params: { id: 1 } } }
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
  fireEvent.click(screen.getByRole('tab', { name: tab }))
  return { latest: () => current }
}

const undo = (): HTMLElement => screen.getByRole('button', { name: 'Undo' })
const nothingToUndo = (): boolean => undo().getAttribute('aria-disabled') === 'true'
const option = (at: number): HTMLElement =>
  within(screen.getByRole('group', { name: 'Option ' + String(at) })).getByLabelText('Value')

type TextField = HTMLInputElement | HTMLTextAreaElement
const FIELDS: [string, string, () => HTMLElement, string][] = [
  ['a JSON property', 'Properties', () => screen.getByLabelText('Extra'), '{"a":2}'],
  ['a colour', 'Properties', () => screen.getByLabelText(/^Tint .modified/), 'blue'],
  ['a JSON choice value', 'Properties', () => option(1), '{"id":2}'],
  ['a number choice value', 'Properties', () => option(2), '3'],
  ['a context path', 'Properties', () => screen.getByLabelText('Subject'), 'user.name'],
  ['an action’s parameters', 'Actions', () => screen.getByLabelText('Parameters'), '{"event":"x"}'],
  ['a code action’s', 'Settings', () => screen.getByLabelText('Default parameters'), '{"id":2}'],
  ['the raw CSS', 'Style', () => screen.getByLabelText('CSS'), 'font-size: 20px'],
  ['a size', 'Style', () => screen.getByLabelText('Text size'), '20'],
]

describe.each(FIELDS)('%s box', (_name, tab, find, typed) => {
  const box = (): TextField => find() as TextField

  it('writes nothing when it is left without an edit', () => {
    open(tab)
    expect(box().value).not.toBe('')

    fireEvent.focus(box())
    fireEvent.blur(box())

    expect(nothingToUndo()).toBe(true)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('puts the stored value back on Escape, and writes nothing on leaving', () => {
    open(tab)
    const stored = box().value

    fireEvent.change(box(), { target: { value: typed } })
    const leavesTheKey = (): boolean => fireEvent.keyDown(box(), { key: 'Escape' })
    expect(leavesTheKey(), 'one Escape also closed the drawer or dialog around it').toBe(false)
    expect(box().value).toBe(stored)
    expect(leavesTheKey(), 'Escape cannot close the drawer or dialog around it').toBe(true)
    fireEvent.blur(box())

    expect(nothingToUndo()).toBe(true)
  })

  it('writes one undo step for an edit, on leaving', () => {
    open(tab)
    const stored = box().value

    fireEvent.change(box(), { target: { value: typed.slice(0, -1) } })
    fireEvent.change(box(), { target: { value: typed } })
    expect(nothingToUndo(), 'written while typing').toBe(true)
    fireEvent.blur(box())
    expect(nothingToUndo()).toBe(false)

    fireEvent.click(undo())
    expect(nothingToUndo()).toBe(true)
    expect(box().value).toBe(stored)
  })
})

describe('a JSON property showing its default', () => {
  const box = (): TextField => screen.getByLabelText('Extra')

  it.each([
    ['respaced', '{"a":1}'],
    ['emptied', ''],
  ])('writes nothing when it is %s, and shows the default again', (_how, typed) => {
    open('Properties')
    const shown = box().value

    fireEvent.change(box(), { target: { value: typed } })
    fireEvent.blur(box())

    expect(nothingToUndo()).toBe(true)
    expect(box().value).toBe(shown)
  })
})

describe('JSON respaced but not changed', () => {
  it.each<[string, string, () => HTMLElement, string]>([
    [
      'an action’s parameters',
      'Actions',
      () => screen.getByLabelText('Parameters'),
      '{"event":"go"}',
    ],
    [
      'default parameters',
      'Settings',
      () => screen.getByLabelText('Default parameters'),
      '{"id":1}',
    ],
    ['a choice value', 'Properties', () => option(1), '{ "id": 1 }'],
  ])('is no edit to %s', (_name, tab, find, typed) => {
    open(tab)
    const box = find() as TextField
    const stored = box.value

    fireEvent.change(box, { target: { value: typed } })
    fireEvent.blur(box)

    expect(nothingToUndo()).toBe(true)
    expect(box.value).toBe(stored)
  })
})

describe('a choice whose value is an object', () => {
  it('shows it as JSON and saves an edit to it', () => {
    const { latest } = open('Properties')
    const box = option(1) as HTMLInputElement
    expect(box.value).toBe('{"id":1}')

    fireEvent.change(box, { target: { value: '{"id":7}' } })
    fireEvent.blur(box)

    expect(latest().root.children?.[0]?.props['options']).toEqual(
      prop([
        { label: 'A', value: { id: 7 } },
        { label: 'B', value: 2 },
      ]),
    )
  })

  it('refuses text that is not JSON, and a number that is not finite', () => {
    open('Properties')
    fireEvent.change(option(1), { target: { value: '{' } })
    fireEvent.blur(option(1))
    expect(screen.getByRole('alert').textContent).toBe('Enter a valid JSON value.')
    fireEvent.keyDown(option(1), { key: 'Escape' })

    fireEvent.change(option(2), { target: { value: '1e999' } })
    fireEvent.blur(option(2))
    expect(screen.getByRole('alert').textContent).toBe('Enter a finite number.')
    expect(nothingToUndo()).toBe(true)
  })
})

describe('the choices editor', () => {
  it('is a group named by its property, whose name labels no single control', () => {
    open('Properties')
    expect(screen.getByRole('group', { name: /^Choices.*modified/ })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Order' })).toBeTruthy()
  })
})

describe('a size that a shorthand sets', () => {
  it('shows the shorthand’s size again after it is cleared', () => {
    open('Style', { ...field(), css: { any: 'padding: 8px' } })
    const box = screen.getByLabelText<HTMLInputElement>('Inside top')
    expect(box.value).toBe('8')

    fireEvent.change(box, { target: { value: '' } })
    fireEvent.blur(box)

    expect(box.value).toBe('8')
  })
})

describe('stored styling with a quote or bracket left open', () => {
  const quoted = 'font-size: 12px; font-family: "Arial'

  it.each([
    ['size', 'a quote', 'Component width', '20', quoted],
    ['size', 'a parenthesis', 'Component width', '20', 'height: calc(1px'],
    ['size', 'a square bracket', 'Component width', '20', 'grid-template-columns: [start'],
    ['color', 'a quote', 'Text color', 'blue', quoted],
  ])('keeps a refused %s in its box and says why, over %s', (_what, _over, label, typed, any) => {
    const { latest } = open('Style', { ...field(), css: { any } })
    const box = screen.getByLabelText<HTMLInputElement>(label)

    fireEvent.change(box, { target: { value: typed } })
    fireEvent.blur(box)

    expect(box.value).toBe(typed)
    expect(document.getElementById(box.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Close the quotes and brackets in Advanced CSS first.',
    )
    expect(latest().root.children?.[0]?.css).toEqual({ any })

    fireEvent.keyDown(box, { key: 'Escape' })
    expect(box.value).toBe('')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps showing the stored unit when another is refused', () => {
    open('Style', { ...field(), css: { any: quoted } })
    const unit = screen.getByLabelText<HTMLSelectElement>('Text size unit')

    fireEvent.change(unit, { target: { value: 'rem' } })

    expect(unit.value).toBe('px')
  })

  it('does not hide a size set for one device when the quote is in the styling for every width', () => {
    const { latest } = open('Style', { ...field(), css: { any: quoted } })
    fireEvent.change(screen.getByLabelText('Applies to'), { target: { value: 'mobile' } })
    const width = screen.getByLabelText<HTMLInputElement>('Component width')

    fireEvent.change(width, { target: { value: '20' } })
    fireEvent.blur(width)

    expect(latest().root.children?.[0]?.css).toEqual({ any: quoted, mobile: 'width: 20px' })
    expect(width.value).toBe('20')
  })
})

describe('stored styling that is refused', () => {
  it('says beside the CSS box that it is not applied', () => {
    open('Style', { ...field(), css: { any: 'color: red }' } })
    const box = screen.getByLabelText('CSS')
    const hint = document.getElementById(box.getAttribute('aria-describedby') ?? '')
    expect(hint?.textContent).toContain('None of this styling is applied because of color')
  })
})
