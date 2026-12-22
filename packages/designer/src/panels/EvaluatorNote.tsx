import type { ReactNode } from 'react'

import { Say } from '../words/Say.js'
import type { Word } from '../words/words.js'

export function evaluatorNoteId(fieldId: string): string {
  return fieldId + '-evaluator-note'
}

export interface EvaluatorNoteProps {
  fieldId: string
  /** Says who runs the expression, and what happens where nobody does. */
  note: Word
}

export function EvaluatorNote({ fieldId, note }: EvaluatorNoteProps): ReactNode {
  return (
    <p id={evaluatorNoteId(fieldId)} className="fs-prop-row__hint">
      <Say word={note} />
    </p>
  )
}
