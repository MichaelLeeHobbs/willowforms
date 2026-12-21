/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { focusFirstError } from './index.js'

function focused(form: ReactNode, errors: Record<string, string>): string | undefined {
  const { container } = render(form)
  const found = focusFirstError(container, errors)
  const active = document.activeElement
  expect(found).toBe(active !== document.body)
  return active?.id
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('focusFirstError', () => {
  it('FILL-ERR-06: goes to the first question with an error in page order, not in error order', () => {
    const form = (
      <>
        <p data-fs-key="name">
          <input id="name" />
        </p>
        <p data-fs-key="city">
          <input id="city" />
        </p>
        <p data-fs-key="email">
          <input id="email" />
        </p>
      </>
    )

    expect(focused(form, { email: 'Required.', city: 'Required.' })).toBe('city')
  })

  it('FILL-ERR-06: goes to the repeated row the error names', () => {
    const form = [0, 1].map((row) => (
      <p key={row} data-fs-key="street" data-fs-row={'addresses[' + row + ']'}>
        <input id={'street' + row} />
      </p>
    ))

    expect(focused(form, { 'addresses[1].street': 'Required.' })).toBe('street1')
  })

  it.each([
    ['an input nobody can tab to', <input key="skipped" tabIndex={-1} />],
    ['a control hidden from assistive technology', <input key="skipped" aria-hidden="true" />],
    [
      'a control inside a part hidden from assistive technology',
      <span key="skipped" aria-hidden="true">
        <button type="button" />
      </span>,
    ],
    ['a disabled control', <input key="skipped" disabled />],
    ['a hidden input', <input key="skipped" type="hidden" />],
  ])('passes over %s for the control beside it', (_what, skipped) => {
    const form = (
      <div data-fs-key="role">
        {skipped}
        <div id="role" role="combobox" tabIndex={0} aria-controls="none" aria-expanded="false" />
      </div>
    )

    expect(focused(form, { role: 'Required.' })).toBe('role')
  })

  it('focuses a control that is itself the component', () => {
    expect(focused(<input id="name" data-fs-key="name" />, { name: 'Required.' })).toBe('name')
  })

  it('goes on to the next error when a component has no control', () => {
    const form = (
      <>
        <p data-fs-key="total">12</p>
        <p data-fs-key="name">
          <input id="name" />
        </p>
      </>
    )

    expect(focused(form, { total: 'Too high.', name: 'Required.' })).toBe('name')
  })

  it('passes over a question whose error is empty text, which no kit draws', () => {
    const form = ['name', 'city'].map((key) => (
      <p key={key} data-fs-key={key}>
        <input id={key} />
      </p>
    ))

    expect(focused(form, { name: '', city: 'Required.' })).toBe('city')
  })

  it('stops at the first control when the window is in the background, where nothing is :focus', () => {
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
      const matching = [...(this.parentNode?.querySelectorAll(selector) ?? [])]
      return selector !== ':focus' && matching.includes(this)
    })
    const visited: string[] = []
    const form = ['name', 'city'].map((key) => (
      <p key={key} data-fs-key={key}>
        <input id={key} onFocus={() => visited.push(key)} />
      </p>
    ))

    expect(focused(form, { name: 'Required.', city: 'Required.' })).toBe('name')
    expect(visited).toEqual(['name'])
  })

  it('leaves focus alone when no question on the page has an error', () => {
    const form = (
      <p data-fs-key="name">
        <input id="name" />
      </p>
    )

    expect(focused(form, { onAnotherStep: 'Required.' })).toBe('')
  })
})
