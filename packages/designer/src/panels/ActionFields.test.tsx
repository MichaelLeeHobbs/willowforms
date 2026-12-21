/** @vitest-environment jsdom */

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ActionRef, FormDocument, Kit } from '@willowforms/core'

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
