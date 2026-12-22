import { useContext, useId } from 'react'
import type { ReactNode } from 'react'
import type { PropValue } from '@willowforms/core'

import { ComputedEditor } from './Binding.js'
import { ConditionEditor, guardMode, useNewCondition } from './ConditionEditor.js'
import { RawEditing } from './rawEditing.js'
import { Say, WordOption } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

export interface GuardRowProps {
  /** The row's label, such as Show when or Apply when. */
  label: Word
  /** What the condition editor's controls are named after. */
  subject: string | Word
  /** The select's name for a value it reads as Always but cannot show, so Always clears it. */
  unrecognised: Word
  /** The expression box's name. */
  expressionName: Word
  /** What `EvaluatorNote` says under the expression box. */
  evaluatorNote: Word
  value: PropValue | undefined
  dataKeys: string[]
  rowDataKeys?: string[] | undefined
  onChange: (next: PropValue | undefined) => void
}

/** There is no translated mode, because a translation key is not a condition. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function GuardRow({
  label,
  subject,
  unrecognised,
  expressionName,
  evaluatorNote,
  value,
  dataKeys,
  rowDataKeys,
  onChange,
}: GuardRowProps): ReactNode {
  const id = useId() + '-fs-guard'
  const newCondition = useNewCondition()
  const inRow = rowDataKeys?.[0]
  const testable = (rowDataKeys?.length ?? 0) + dataKeys.length
  const mode = guardMode(value)
  const raw = useContext(RawEditing)

  return (
    <div
      className={
        'fs-prop-row' +
        (value ? ' is-set is-binding' : '') +
        (mode === 'condition' || mode === 'computed' ? ' fs-prop-row--wide' : '')
      }
    >
      <label htmlFor={id + '-mode'}>
        <Say word={label} />
      </label>
      <div className="fs-prop-row__control">
        <select
          id={id + '-mode'}
          className="fs-binding__mode"
          value={mode}
          disabled={!raw && mode === 'computed'}
          aria-describedby={testable === 0 ? id + '-hint' : undefined}
          onChange={(e) => {
            const chosen = e.target.value
            if (chosen === 'always') return onChange(undefined)
            if (chosen === 'never') return onChange({ kind: 'static', value: false })
            if (chosen === 'computed') return onChange({ kind: 'computed', expression: '' })
            if (chosen !== 'condition') return

            if (inRow !== undefined) {
              return onChange({ kind: 'condition', condition: newCondition(inRow, 'row') })
            }
            const first = dataKeys[0]
            if (first) onChange({ kind: 'condition', condition: newCondition(first) })
          }}
        >
          <WordOption value="always" word={word('guard.always')} />
          <WordOption value="never" word={word('guard.never')} />
          {mode === 'other' && <WordOption value="other" word={unrecognised} />}
          {/* A condition naming no field is false and would hide the component for good. */}
          <WordOption value="condition" disabled={testable === 0} word={word('guard.condition')} />
          {(raw || mode === 'computed') && (
            <WordOption value="computed" word={word('guard.expression')} />
          )}
        </select>

        {value?.kind === 'condition' && (
          <ConditionEditor
            id={id}
            subject={subject}
            value={value.condition}
            dataKeys={dataKeys}
            rowDataKeys={rowDataKeys}
            onChange={(condition) => onChange({ kind: 'condition', condition })}
          />
        )}

        {value?.kind === 'computed' && (
          <ComputedEditor
            id={id}
            name={expressionName}
            value={value}
            evaluatorNote={evaluatorNote}
            onChange={onChange}
          />
        )}
      </div>

      {testable === 0 && (
        <p id={id + '-hint'} className="fs-prop-row__hint">
          <Say word={word('guard.nothingToTest')} />
        </p>
      )}
    </div>
  )
}
