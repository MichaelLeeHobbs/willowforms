/** @vitest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { RenameResult } from '../store.js'
import { DraftInput } from './DraftInput.js'

const accept = (): RenameResult => ({ ok: true })

function draw(props: Partial<Parameters<typeof DraftInput>[0]> = {}): {
  box: HTMLInputElement
  onCommit: ReturnType<typeof vi.fn>
} {
  const onCommit = vi.fn(props.onCommit ?? accept)
  render(<DraftInput id="box" aria-label="Box" value="saved" {...props} onCommit={onCommit} />)
  return { box: screen.getByLabelText('Box'), onCommit }
}

describe('a draft text box', () => {
  it('commits nothing while typing, then the draft on Enter', () => {
    const { box, onCommit } = draw()
    fireEvent.change(box, { target: { value: 'typed' } })
    expect(onCommit).not.toHaveBeenCalled()

    fireEvent.keyDown(box, { key: 'Enter' })

    expect(onCommit).toHaveBeenCalledWith('typed', { badInput: false })
  })

  it('commits on blur', () => {
    const { box, onCommit } = draw()
    fireEvent.change(box, { target: { value: 'typed' } })
    fireEvent.blur(box)
    expect(onCommit).toHaveBeenCalledWith('typed', { badInput: false })
  })

  it('restores the saved value on Escape without committing', () => {
    const { box, onCommit } = draw()
    fireEvent.change(box, { target: { value: 'typed' } })
    fireEvent.keyDown(box, { key: 'Escape' })
    fireEvent.blur(box)
    expect(box.value).toBe('saved')
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('commits nothing for a box that was only focused, even when normalizing would change it', () => {
    const { box, onCommit } = draw({ value: ' saved ', normalize: (text) => text.trim() })
    fireEvent.blur(box)
    expect(onCommit).not.toHaveBeenCalled()
    expect(box.value).toBe(' saved ')
  })

  it('commits the normalized draft and shows it', () => {
    const { box, onCommit } = draw({ normalize: (text) => text.trim() })
    fireEvent.change(box, { target: { value: '  typed  ' } })
    fireEvent.blur(box)
    expect(onCommit).toHaveBeenCalledWith('typed', { badInput: false })
    expect(box.value).toBe('typed')
  })

  it('shows a refusal and restores the saved value', () => {
    const { box } = draw({ onCommit: () => ({ ok: false, reason: 'Taken.' }) })
    fireEvent.change(box, { target: { value: 'typed' } })
    fireEvent.blur(box)
    expect(screen.getByRole('alert').textContent).toBe('Taken.')
    expect(box.getAttribute('aria-describedby')).toBe('box-error')
    expect(box.value).toBe('saved')
  })

  it('keeps a refused draft to correct when asked to', () => {
    const { box } = draw({ keepRefused: true, onCommit: () => ({ ok: false, reason: 'No.' }) })
    fireEvent.change(box, { target: { value: 'typed' } })
    fireEvent.blur(box)
    expect(box.value).toBe('typed')
    expect(screen.getByRole('alert').textContent).toBe('No.')
  })

  it('reverts silently on a refusal with no reason', () => {
    const { box } = draw({ onCommit: () => ({ ok: false, reason: '' }) })
    fireEvent.change(box, { target: { value: 'typed' } })
    fireEvent.blur(box)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(box.value).toBe('saved')
  })

  it('takes the refusal away once the author types again', () => {
    const { box } = draw({ keepRefused: true, onCommit: () => ({ ok: false, reason: 'No.' }) })
    fireEvent.change(box, { target: { value: 'typed' } })
    fireEvent.blur(box)
    expect(screen.getByRole('alert')).toBeTruthy()

    fireEvent.change(box, { target: { value: 'typed again' } })

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('describes the box by its hint until there is an error', () => {
    const { box } = draw({ hintId: 'hint' })
    expect(box.getAttribute('aria-describedby')).toBe('hint')
  })
})
