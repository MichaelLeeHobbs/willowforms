import { useState } from 'react'
import type { InputHTMLAttributes, KeyboardEvent, ReactNode } from 'react'

import { Say } from '../words/Say.js'
import type { Message } from '../words/words.js'

export type DraftResult = { ok: true } | { ok: false; reason: Message }

type Passed = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  | 'type'
  | 'className'
  | 'placeholder'
  | 'min'
  | 'max'
  | 'step'
  | 'spellCheck'
  | 'readOnly'
  | 'lang'
  | 'aria-label'
>

export interface DraftInputProps extends Passed {
  id: string
  value: string
  /**
   * Runs on blur and Enter, with the normalized draft, only when the box was edited and the
   * normalized draft differs from `value`. A
   * refusal with an empty reason reverts silently. `badInput` is the number box's own
   * `validity.badInput`: such a box reports its value as `''`.
   */
  onCommit: (draft: string, state: { badInput: boolean }) => DraftResult
  /** Applied to the draft before it is compared or committed, and written back into the box. */
  normalize?: (draft: string) => string
  /** Leaves a refused draft in the box to correct, rather than restoring `value`. */
  keepRefused?: boolean
  /** A textarea of this many rows. Enter adds a line there, so only blur commits. */
  rows?: number
  /** Described by this when there is no error. */
  hintId?: string | undefined
}

/**
 * A text box edited as a draft: typing changes only the box, blur or Enter commits, and Escape
 * restores `value`. Each commit is one undo entry, and a half-typed value never reaches the
 * document.
 */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function DraftInput({
  id,
  value,
  onCommit,
  normalize,
  keepRefused,
  rows,
  hintId,
  ...passed
}: DraftInputProps): ReactNode {
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  const [error, setError] = useState<Message>('')
  const [badInput, setBadInput] = useState(false)

  if (value !== seen) {
    setSeen(value)
    setDraft(value)
    setError('')
    setBadInput(false)
  }

  const commit = (): void => {
    // Before normalizing: a value the document holds in a form normalizing would change must
    // survive a box that was only focused.
    if (draft === value && !badInput) {
      setError('')
      return
    }
    const next = normalize ? normalize(draft) : draft
    if (next !== draft) setDraft(next)
    if (next === value && !badInput) {
      setError('')
      return
    }
    const result = onCommit(next, { badInput })
    if (result.ok) {
      setError('')
      // Resyncs on the next render when the document holds something other than what was
      // committed, such as a cleared data key that falls back to the component key.
      setSeen(next)
      return
    }
    setError(result.reason)
    if (!keepRefused) {
      setDraft(value)
      setBadInput(false)
    }
  }

  const revert = (event: KeyboardEvent): void => {
    // With nothing to restore, Escape is the browser's, to close a drawer or the host's dialog.
    if (draft !== value || badInput) event.preventDefault()
    setDraft(value)
    setError('')
    setBadInput(false)
  }

  const errorId = id + '-error'
  const shared = {
    id,
    value: draft,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? errorId : hintId,
    onBlur: commit,
  }

  return (
    <>
      {rows === undefined ? (
        <input
          {...passed}
          {...shared}
          type={passed.type ?? 'text'}
          onChange={(e) => {
            setDraft(e.target.value)
            setBadInput(passed.type === 'number' && e.target.validity.badInput)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            }
            if (e.key === 'Escape') revert(e)
          }}
        />
      ) : (
        <textarea
          {...passed}
          {...shared}
          rows={rows}
          onChange={(e) => {
            setDraft(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') revert(e)
          }}
        />
      )}
      {error && (
        <span id={errorId} className="fs-prop-row__error" role="alert">
          <Say word={error} />
        </span>
      )}
    </>
  )
}
