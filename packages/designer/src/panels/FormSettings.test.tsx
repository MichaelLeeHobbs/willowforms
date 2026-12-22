/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { createDocument, MAX_KEY_LENGTH } from '@willowforms/core'
import type { Kit } from '@willowforms/core'
import type { NodeRendererProps, RendererKit } from '@willowforms/renderer'

import { Designer } from '../Designer.js'

function Screen_({ nodeProps, children }: NodeRendererProps): ReactNode {
  return <div {...nodeProps}>{children}</div>
}

const kit: Kit = { id: 'fake', label: 'Fake', components: [] }
const rendererKit: RendererKit = { id: 'fake', renderers: { Screen: Screen_ } }

function open(): void {
  const document = createDocument('Settings', 'settings')
  document.actions = { prepare: { name: 'prepare', body: '', params: {} } }
  render(<Designer initialDocument={document} kit={kit} rendererKit={rendererKit} />)
  fireEvent.click(screen.getAllByRole('tab', { name: 'Settings' }).at(-1)!)
}

const refuseAction = (): void => {
  fireEvent.click(screen.getByRole('button', { name: 'Add action' }))
}

const refuseParams = (): void => {
  const field = screen.getByLabelText('Default parameters')
  fireEvent.change(field, { target: { value: '{ not json' } })
  fireEvent.blur(field)
}

const refuseLanguage = (): void => {
  fireEvent.click(screen.getByRole('button', { name: 'Add language' }))
}

it('A11Y-SR-25: names each language in its controls, and each code action as a group', () => {
  open()
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'fr' } })
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'French' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add language' }))

  for (const language of ['English', 'French']) {
    expect(screen.getByRole('radio', { name: 'Default language, ' + language })).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Right to left, ' + language })).toBeTruthy()
  }
  const action = within(screen.getByRole('group', { name: 'prepare' }))
  expect(action.getByLabelText('Default parameters')).toBeTruthy()
})

it('A11Y-SR-25: tells two languages of one name apart in every control', () => {
  open()
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'en-GB' } })
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'English' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add language' }))

  for (const tag of ['en-US', 'en-GB']) {
    expect(screen.getByRole('radio', { name: 'Default language, English ' + tag })).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Right to left, English ' + tag })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove English ' + tag })).toBeTruthy()
  }
})

it('keeps each designer on a page to its own default language', () => {
  open()
  open()

  const [first, second] = screen.getAllByRole<HTMLInputElement>('radio')
  expect(first!.name).not.toBe(second!.name)
  expect(first!.checked).toBe(true)
  expect(second!.checked).toBe(true)
})

it('ACT-AUTH-24: refuses a new code action whose name is taken or breaks the key rules', () => {
  const start = createDocument('Settings', 'settings')
  start.actions = { prepare: { name: 'prepare', body: 'return []', params: { a: 1 } } }
  let latest = start
  render(
    <Designer
      initialDocument={start}
      kit={kit}
      rendererKit={rendererKit}
      onChange={(next) => {
        latest = next
      }}
    />,
  )
  fireEvent.click(screen.getAllByRole('tab', { name: 'Settings' }).at(-1)!)
  const add = (name: string): void => {
    fireEvent.change(screen.getByLabelText('New code action name'), { target: { value: name } })
    fireEvent.click(screen.getByRole('button', { name: 'Add action' }))
  }

  for (const [name, reason] of [
    ['prepare', 'prepare already exists.'],
    [' prepare ', 'prepare already exists.'],
    ['', 'A key cannot be empty.'],
    ['2nd', 'A key must start with a letter or underscore'],
    ['send-mail', 'A key must start with a letter or underscore'],
    ['constructor', 'constructor is reserved'],
    ['a'.repeat(MAX_KEY_LENGTH + 1), 'A key can be at most'],
  ] as const) {
    add(name)
    expect(screen.getByRole('alert').textContent).toContain(reason)
    expect(latest.actions).toEqual(start.actions)
  }

  add('prepare2')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(Object.keys(latest.actions)).toEqual(['prepare', 'prepare2'])
})

describe('an error in Settings', () => {
  it.each([
    ['New code action name', refuseAction],
    ['Default parameters', refuseParams],
    ['Code', refuseLanguage],
  ])('is an alert that describes the %s field', (label, refuse) => {
    open()
    const field = screen.getByLabelText(label)
    expect(field.getAttribute('aria-describedby')).toBeNull()

    refuse()

    const alert = screen.getByRole('alert')
    expect(alert.textContent).not.toBe('')
    expect(alert.id).not.toBe('')
    expect(field.getAttribute('aria-describedby')).toBe(alert.id)
    expect(field.getAttribute('aria-invalid')).toBe('true')
  })

  it.each([
    ['New code action name', refuseAction],
    ['Code', refuseLanguage],
  ])('changes when the %s field is refused for the same reason again', (_label, refuse) => {
    open()

    refuse()
    const first = screen.getByRole('alert').textContent
    refuse()

    expect(screen.getByRole('alert').textContent).not.toBe(first)
    expect(screen.getByRole('alert').textContent).toContain(first)
  })

  it('stays as it is when an invalid field is left without an edit', () => {
    open()
    refuseParams()
    const first = screen.getByRole('alert').textContent

    fireEvent.blur(screen.getByLabelText('Default parameters'))

    expect(screen.getByRole('alert').textContent).toBe(first)
  })
})
