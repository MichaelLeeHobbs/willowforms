import type { ReactNode } from 'react'

export function evaluatorNoteId(fieldId: string): string {
  return fieldId + '-evaluator-note'
}

export interface EvaluatorNoteProps {
  fieldId: string
  /** Finishes the sentence "With no evaluator injected, …". */
  withoutEvaluator: string
}

/** docs/spec/07-bindings.md "Computed": the panel says what no evaluator does, next to the editor. */
export function EvaluatorNote({ fieldId, withoutEvaluator }: EvaluatorNoteProps): ReactNode {
  return (
    <p id={evaluatorNoteId(fieldId)} className="fs-prop-row__hint">
      Runs through the evaluator the host injects. With no evaluator injected, {withoutEvaluator}
    </p>
  )
}
