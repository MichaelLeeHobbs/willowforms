import { useContext, useId } from 'react'
import type { ReactNode } from 'react'
import type { PropValue } from '@willowforms/core'

import { ComputedEditor } from './Binding.js'
import { ConditionEditor, guardMode, useNewCondition } from './ConditionEditor.js'
import { RawEditing } from './rawEditing.js'

export interface GuardRowProps {
  /** The row's label, such as Show when or Apply when. */
  label: string
  /** What the condition editor's controls are named after. */
  subject: string
  /** The select's name for a value it reads as Always but cannot show, so Always clears it. */
  unrecognised: string
  /** Prefixes "expression" in the expression box's name. */
  expressionLabel: string
  /** Finishes "With no evaluator injected, …". */
  withoutEvaluator: string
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
  expressionLabel,
  withoutEvaluator,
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
      <label htmlFor={id + '-mode'}>{label}</label>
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
          <option value="always">Always</option>
          <option value="never">Never</option>
          {mode === 'other' && <option value="other">{unrecognised}</option>}
          {/* A condition naming no field is false and would hide the component for good. */}
          <option value="condition" disabled={testable === 0}>
            A condition
          </option>
          {(raw || mode === 'computed') && <option value="computed">An expression</option>}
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
            label={expressionLabel}
            value={value}
            withoutEvaluator={withoutEvaluator}
            onChange={onChange}
          />
        )}
      </div>

      {testable === 0 && (
        <p id={id + '-hint'} className="fs-prop-row__hint">
          No other component holds data yet, so there is nothing to test against.
        </p>
      )}
    </div>
  )
}
