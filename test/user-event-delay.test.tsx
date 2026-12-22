// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

it('does not wait on a timer for each key typed', async () => {
  const user = userEvent.setup()
  render(<input aria-label="Name" />)
  const input = screen.getByLabelText<HTMLInputElement>('Name')
  const typed = 'Ada Lovelace'
  const timers = vi.spyOn(globalThis, 'setTimeout')

  await user.type(input, typed)

  expect(input.value).toBe(typed)
  // Testing Library and React set one or two of their own for the whole call.
  expect(timers.mock.calls.length).toBeLessThan(typed.length)
})
