import type { ReactNode } from 'react'

export function evaluatorNoteId(fieldId: string): string {
  return fieldId + '-evaluator-note'
}

export interface EvaluatorNoteProps {
  fieldId: string
  /** Finishes the sentence "With no evaluator injected, …". */
  withoutEvaluator: string
}

export function EvaluatorNote({ fieldId, withoutEvaluator }: EvaluatorNoteProps): ReactNode {
  return (
    <p id={evaluatorNoteId(fieldId)} className="fs-prop-row__hint">
      Runs through the evaluator the host injects. With no evaluator injected, {withoutEvaluator}
    </p>
  )
}
