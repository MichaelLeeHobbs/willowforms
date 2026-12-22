/** @vitest-environment jsdom */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { useRowFocus } from './row-focus.js'

/** A kit's list, whose host decides when, and whether, the row really goes. */
function List({
  rows,
  minimum = 0,
  maximum = 9,
}: {
  rows: number
  minimum?: number
  maximum?: number
}): ReactElement {
  const { list, addButton, removing } = useRowFocus(rows)
  return (
    <div role="group" aria-label="Rows" ref={list}>
      {Array.from({ length: rows }, (_, index) => (
        <button
          key={index}
          disabled={rows <= minimum}
          onClick={(event) => {
            removing(event.currentTarget)
          }}
        >
          Remove {index + 1}
        </button>
      ))}
      <button ref={addButton} disabled={rows >= maximum}>
        Add
      </button>
      <input aria-label="Elsewhere" />
    </div>
  )
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name })

function press(name: string): void {
  act(() => {
    button(name).focus()
  })
  fireEvent.click(button(name))
}

describe('A11Y-FORM-31: focus after a row is removed', () => {
  it('waits for the host to take the row away', () => {
    const { rerender } = render(<List rows={2} />)
    press('Remove 2')
    expect(document.activeElement).toBe(button('Remove 2'))
    rerender(<List rows={1} />)
    expect(document.activeElement).toBe(button('Add'))
  })

  it('leaves the button of the row that took the place', () => {
    const { rerender } = render(<List rows={3} />)
    press('Remove 1')
    rerender(<List rows={2} />)
    expect(document.activeElement).toBe(button('Remove 1'))
  })

  it('goes to Add when the minimum disables the pressed button', () => {
    const { rerender } = render(<List rows={3} minimum={2} />)
    press('Remove 1')
    rerender(<List rows={2} minimum={2} />)
    expect(document.activeElement).toBe(button('Add'))
  })

  it('goes to the list while there are still too many rows to add one', () => {
    const { rerender } = render(<List rows={5} maximum={3} />)
    press('Remove 5')
    rerender(<List rows={4} maximum={3} />)
    const list = screen.getByRole('group', { name: 'Rows' })
    expect(document.activeElement).toBe(list)
    act(() => {
      list.blur()
    })
    expect(list.hasAttribute('tabindex')).toBe(false)
  })

  it('leaves a respondent who has moved on where they are', () => {
    const { rerender } = render(<List rows={1} />)
    press('Remove 1')
    act(() => {
      screen.getByRole('textbox', { name: 'Elsewhere' }).focus()
    })
    rerender(<List rows={0} />)
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Elsewhere' }))
  })

  it('takes no focus for a press that had none', () => {
    const { rerender } = render(<List rows={1} />)
    fireEvent.click(button('Remove 1'))
    rerender(<List rows={0} />)
    expect(document.activeElement).toBe(document.body)
  })

  it('takes no focus when the host itself drops a row later', () => {
    const { rerender } = render(<List rows={3} />)
    press('Remove 1')
    rerender(<List rows={2} />)
    act(() => {
      button('Remove 1').blur()
    })
    rerender(<List rows={0} />)
    expect(document.activeElement).toBe(document.body)
  })

  it('keeps focus in a list inside a shadow root', () => {
    const host = document.body.appendChild(document.createElement('div'))
    const root = host.attachShadow({ mode: 'open' })
    const container = root.appendChild(document.createElement('div'))
    const { rerender } = render(<List rows={1} />, { container })
    const remove = within(container).getByRole('button', { name: 'Remove 1' })
    act(() => {
      remove.focus()
    })
    fireEvent.click(remove)
    rerender(<List rows={0} />)
    expect(root.activeElement).toBe(within(container).getByRole('button', { name: 'Add' }))
    cleanup()
    host.remove()
  })
})
