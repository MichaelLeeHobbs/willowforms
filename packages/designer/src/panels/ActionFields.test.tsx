/** @vitest-environment jsdom */

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { FormDocument, Kit } from '@willowforms/core'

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

describe('ActionFields error text', () => {
  it('names the maximum when a row number is above the range', async () => {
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
    await user.type(box, '1000000000000000')
    await user.tab()
    expect(screen.getByRole('alert').textContent).toContain('at most 999999999999999')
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
    const alert = screen.getByRole('alert').textContent ?? ''
    expect(alert).toBe('Enter a valid JSON object.')
    expect(alert).not.toMatch(/Unexpected token|position/i)
  })
})
