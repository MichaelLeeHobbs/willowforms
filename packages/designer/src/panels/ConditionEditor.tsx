import { useContext } from 'react'
import type { ReactNode } from 'react'
import { jsonToString } from '@willowforms/core'
import type { Condition, JsonValue, Operand, PropValue } from '@willowforms/core'

import { YesNoAnswers, encodeRef, useAnswerName } from './answers.js'
import type { AnswerScope } from './answers.js'
import { DraftInput } from './DraftInput.js'
import { RemoveButton } from './RemoveButton.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

const COMPARISONS = ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'] as const
const UNARY = ['empty', 'notEmpty', 'truthy', 'falsy'] as const
const MEMBERSHIP = ['in', 'notIn'] as const
const GROUPS = ['and', 'or'] as const

type Ref = Extract<Operand, { kind: 'ref' }>

const literal = (value: JsonValue): Operand => ({ kind: 'literal', value })

const refTo = (dataKey: string, scope: AnswerScope | undefined): Ref =>
  scope === 'row' ? { kind: 'ref', dataKey, scope } : { kind: 'ref', dataKey }

const TESTS: Condition['op'][] = [...COMPARISONS, ...UNARY, ...MEMBERSHIP]
const COMBINATIONS: Condition['op'][] = [...GROUPS, 'not']
const ORDER: Condition['op'][] = [...TESTS, ...COMBINATIONS]

function asList<T>(value: T[] | undefined): T[] {
  return Array.isArray(value) ? value : []
}

function asOperand(value: Operand | undefined): Operand {
  if (!value || typeof value !== 'object') return literal('')
  if (value.kind === 'ref') return typeof value.dataKey === 'string' ? value : literal('')
  if (value.kind === 'context') return typeof value.path === 'string' ? value : literal('')
  if (value.kind === 'literal') return value
  return literal('')
}

/** The first test a group holds, however deep, or the condition itself when it is a test. */
function firstTest(condition: Condition): Condition | undefined {
  if (!('conditions' in condition) && !('condition' in condition)) return condition
  const held = 'conditions' in condition ? asList(condition.conditions) : [condition.condition]
  for (const inner of held) {
    const test = firstTest(asCondition(inner))
    if (test) return test
  }
  return undefined
}

function morph(current: Condition, op: Condition['op']): Condition {
  const test = firstTest(current) ?? current

  const firstOperand: Operand =
    'left' in test ? asOperand(test.left) : 'value' in test ? asOperand(test.value) : literal('')

  if ((COMPARISONS as readonly string[]).includes(op)) {
    const right: Operand = 'right' in test ? asOperand(test.right) : literal('')
    return { op: op as (typeof COMPARISONS)[number], left: firstOperand, right }
  }
  if ((UNARY as readonly string[]).includes(op)) {
    return { op: op as (typeof UNARY)[number], value: firstOperand }
  }
  if ((MEMBERSHIP as readonly string[]).includes(op)) {
    const options = 'options' in test ? asList(test.options) : []
    return { op: op as (typeof MEMBERSHIP)[number], value: firstOperand, options }
  }
  if ((GROUPS as readonly string[]).includes(op)) {
    const carried = 'conditions' in current ? asList(current.conditions) : [current]
    return { op: op as (typeof GROUPS)[number], conditions: carried }
  }
  if (op === 'not') {
    return { op: 'not', condition: 'condition' in current ? current.condition : current }
  }

  return current
}

function asCondition(value: Condition | undefined): Condition {
  if (!value || typeof value !== 'object') return { op: 'truthy', value: literal('') }
  // For an op with no option, the select would show its first one, and no operand would
  // be drawn.
  if (!(ORDER as string[]).includes(value.op)) return { op: 'truthy', value: literal('') }
  // A host's document can leave out a part. It is drawn empty, so that the author can fill it in.
  if (value.op === 'and' || value.op === 'or')
    return { ...value, conditions: asList(value.conditions) }
  if (value.op === 'not') return { ...value, condition: value.condition ?? asCondition(undefined) }
  return value
}

/** Core reads an unticked box's `false` as answered, so "is not empty" cannot test one. */
function startingTest(ref: Ref, yesNo: ReadonlySet<string>): 'truthy' | 'notEmpty' {
  return yesNo.has(encodeRef(ref.scope ?? 'form', ref.dataKey)) ? 'truthy' : 'notEmpty'
}

/**
 * Pass `row` scope inside a repeater: seeded at form scope there, the condition
 * is false from the start and everything under it stops being validated.
 */
export function useNewCondition(): (dataKey: string, scope?: AnswerScope) => Condition {
  const yesNo = useContext(YesNoAnswers)
  return (dataKey, scope) => {
    const value = refTo(dataKey, scope)
    return { op: startingTest(value, yesNo), value }
  }
}

/** Moves the old answer's starting test to the new answer's, and leaves any other test alone. */
function retarget(
  current: Extract<Condition, { value: Operand }>,
  value: Operand,
  yesNo: ReadonlySet<string>,
): Condition {
  if (value.kind !== 'ref') return { ...current, value }
  const from = asOperand(current.value)
  const starting =
    from.kind === 'ref'
      ? current.op === startingTest(from, yesNo)
      : current.op === 'truthy' || current.op === 'notEmpty'
  return starting ? { op: startingTest(value, yesNo), value } : { ...current, value }
}

export type GuardMode = 'always' | 'never' | 'condition' | 'computed' | 'other'

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function guardMode(value: PropValue | undefined): GuardMode {
  if (!value) return 'always'
  if (value.kind === 'static' && !value.value) return 'never'
  if (value.kind === 'condition' || value.kind === 'computed') return value.kind
  return 'other'
}

interface OperandFieldProps {
  id: string
  label: Word
  /** The name of the select that says where the value comes from. */
  sourceLabel: Word
  value: Operand
  dataKeys: string[]
  /** Undefined means no enclosing row; `[]` is a row with no keys. */
  rowDataKeys?: string[] | undefined
  onChange: (next: Operand) => void
}

function decodeRef(encoded: string): Ref {
  const at = encoded.indexOf(':')
  return refTo(encoded.slice(at + 1), encoded.slice(0, at) === 'row' ? 'row' : 'form')
}

function OperandField({
  id,
  label,
  sourceLabel,
  value: raw,
  dataKeys,
  rowDataKeys,
  onChange,
}: OperandFieldProps): ReactNode {
  const { say } = useWording()
  const answerName = useAnswerName()
  const value = asOperand(raw)
  const isRef = value.kind === 'ref'
  const isContext = value.kind === 'context'
  const scope: AnswerScope = isRef && value.scope === 'row' ? 'row' : 'form'
  // Checked against the claimed scope only: a name in both scopes is two answers.
  const known = isRef && (scope === 'row' ? (rowDataKeys ?? []) : dataKeys).includes(value.dataKey)

  const option = (key: string, of: AnswerScope): ReactNode => (
    <option key={encodeRef(of, key)} value={encodeRef(of, key)}>
      {answerName(of, key)}
    </option>
  )

  return (
    <div className="fs-condition__operand">
      <label className="fs-visually-hidden" htmlFor={id + '-kind'}>
        <Say word={sourceLabel} />
      </label>
      <select
        id={id + '-kind'}
        value={value.kind}
        onChange={(e) => onChange(switchKind(value, e.target.value, dataKeys, rowDataKeys))}
      >
        <WordOption value="ref" word={word('operand.field')} />
        <WordOption value="literal" word={word('operand.value')} />
        <WordOption value="context" word={word('operand.websiteValue')} />
      </select>

      <label className="fs-visually-hidden" htmlFor={id}>
        <Say word={label} />
      </label>
      {isRef && (
        <select
          id={id}
          value={encodeRef(scope, value.dataKey)}
          onChange={(e) => onChange(decodeRef(e.target.value))}
        >
          {/* An unknown key is shown as it stands rather than letting the select fall back to the first option. */}
          {!known &&
            (value.dataKey ? (
              <option value={encodeRef(scope, value.dataKey)}>{value.dataKey}</option>
            ) : (
              <WordOption value={encodeRef(scope, '')} word={word('operand.none')} />
            ))}
          {rowDataKeys === undefined ? (
            dataKeys.map((key) => option(key, 'form'))
          ) : (
            <>
              <optgroup label={say(word('condition.thisRow'))}>
                {rowDataKeys.map((key) => option(key, 'row'))}
              </optgroup>
              <optgroup label={say(word('condition.thisForm'))}>
                {dataKeys.map((key) => option(key, 'form'))}
              </optgroup>
            </>
          )}
        </select>
      )}
      {isContext && (
        <DraftInput
          id={id}
          // eslint-disable-next-line words/no-restricted-syntax -- an example of code, the same in every language.
          placeholder="user.role"
          value={value.path}
          onCommit={(path) => {
            onChange({ kind: 'context', path })
            return { ok: true }
          }}
        />
      )}
      {!isRef && !isContext && (
        <LiteralField id={id} value={value.value} onCommit={(next) => onChange(literal(next))} />
      )}
    </div>
  )
}

/**
 * Nothing carries across kinds: a data key, a context path and a literal only
 * look alike, and a carried value reads plausibly while testing something else.
 */
function switchKind(
  current: Operand,
  kind: string,
  dataKeys: string[],
  rowDataKeys?: string[],
): Operand {
  // Inside a row, start on the row: a form-scope ref there is false, hides the
  // component and skips its validation.
  if (kind === 'ref') {
    const inRow = rowDataKeys?.[0]
    if (inRow !== undefined) return refTo(inRow, 'row')
    const first = dataKeys[0]
    // No key to offer: a ref with an empty dataKey fails `validateDocument`.
    if (first === undefined) return literal('')
    return refTo(first, 'form')
  }
  if (kind === 'context') return { kind: 'context', path: '' }
  return literal(current.kind === 'literal' ? current.value : '')
}

function LiteralField({
  id,
  value,
  onCommit,
}: {
  id: string
  value: JsonValue
  onCommit: (next: JsonValue) => void
}): ReactNode {
  return (
    <DraftInput
      id={id}
      value={spell(value)}
      normalize={(draft) => spell(coerce(draft))}
      onCommit={(draft) => {
        onCommit(coerce(draft))
        return { ok: true }
      }}
    />
  )
}

function spell(value: JsonValue): string {
  if (value === null || typeof value === 'object') return JSON.stringify(value)
  const plain = jsonToString(value)
  return coerce(plain) === value ? plain : JSON.stringify(value)
}

function coerce(text: string): JsonValue {
  if (text === '') return ''

  const first = text.trim()[0]
  if (first === '"' || first === '{' || first === '[') {
    try {
      return JSON.parse(text) as JsonValue
    } catch {
      // Not JSON after all. Fall through and treat it as the text it is.
    }
  }

  if (text === 'true') return true
  if (text === 'false') return false

  const asNumber = Number(text)
  // JSON has no Infinity: a document holding one is saved with `null` in its place.
  if (Number.isFinite(asNumber) && String(asNumber) === text) return asNumber
  return text
}

function OptionsField({
  id,
  options,
  onCommit,
}: {
  id: string
  options: JsonValue[]
  onCommit: (next: JsonValue[]) => void
}): ReactNode {
  const { attrs } = useWording()
  // A typed null is text everywhere else; here it can be the stored option on that line.
  const holdsNull = options.includes(null)
  const spellLines = (values: JsonValue[]): string =>
    values.map((value) => spellLine(value, holdsNull)).join('\n')

  return (
    <>
      <label className="fs-visually-hidden" htmlFor={id}>
        <Say word={word('condition.options')} />
      </label>
      <DraftInput
        id={id}
        rows={3}
        {...(options.length === 0
          ? attrs({ placeholder: word('condition.optionsPlaceholder') })
          : {})}
        value={spellLines(options)}
        normalize={(draft) => spellLines(parseLines(draft, holdsNull))}
        onCommit={(draft) => {
          onCommit(parseLines(draft, holdsNull))
          return { ok: true }
        }}
      />
    </>
  )
}

/** Quoted where its own line would not read back as it: empty text, a line break, outer spaces. */
function spellLine(value: JsonValue, holdsNull: boolean): string {
  const plain = spell(value)
  const [read, ...rest] = parseLines(plain, holdsNull)
  return read === value && rest.length === 0 ? plain : JSON.stringify(value)
}

function parseLines(text: string, holdsNull: boolean): JsonValue[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => (holdsNull && line === 'null' ? null : coerce(line)))
}

export interface ConditionEditorProps {
  id: string
  value: Condition
  dataKeys: string[]
  rowDataKeys?: string[] | undefined
  onChange: (next: Condition) => void
  remove?: ReactNode
  /**
   * What the condition guards, such as `Show when` or a rule's name. With `position`, it
   * names each nested Remove (`Remove Required condition 1.2`), so that no two Remove
   * buttons in one panel share a name: one panel can hold several condition editors.
   */
  subject: string | Word
  position?: string | undefined
  /** Names a nested condition's controls as a group. The outermost one's row names it. */
  group?: Word
}

export function ConditionEditor({
  id,
  value: raw,
  dataKeys,
  rowDataKeys,
  onChange,
  remove,
  subject,
  position,
  group,
}: ConditionEditorProps): ReactNode {
  const { say } = useWording()
  const yesNo = useContext(YesNoAnswers)
  const newCondition = useNewCondition()
  const value = asCondition(raw)
  const hasLeft = 'left' in value
  const hasValue = 'value' in value

  return (
    <div className="fs-condition" {...(group ? { role: 'group', 'aria-label': say(group) } : {})}>
      <div className="fs-condition__head">
        {hasLeft && (
          <OperandField
            id={id + '-left'}
            label={word('condition.left')}
            sourceLabel={word('condition.leftSource')}
            value={value.left}
            dataKeys={dataKeys}
            rowDataKeys={rowDataKeys}
            onChange={(left) => onChange({ ...value, left })}
          />
        )}
        {hasValue && (
          <OperandField
            id={id + '-value'}
            label={word('condition.subject')}
            sourceLabel={word('condition.subjectSource')}
            value={value.value}
            dataKeys={dataKeys}
            rowDataKeys={rowDataKeys}
            onChange={(next) => onChange(retarget(value, next, yesNo))}
          />
        )}

        <label className="fs-visually-hidden" htmlFor={id + '-op'}>
          <Say word={word('condition.comparison')} />
        </label>
        <select
          id={id + '-op'}
          className="fs-condition__op"
          value={value.op}
          onChange={(e) => onChange(morph(value, e.target.value as Condition['op']))}
        >
          {TESTS.map((op) => (
            <WordOption key={op} value={op} word={word(`comparison.${op}`)} />
          ))}
          <optgroup label={say(word('condition.combine'))}>
            {COMBINATIONS.map((op) => (
              <WordOption key={op} value={op} word={word(`comparison.${op}`)} />
            ))}
          </optgroup>
        </select>

        {'right' in value && (
          <OperandField
            id={id + '-right'}
            label={word('condition.right')}
            sourceLabel={word('condition.rightSource')}
            value={value.right}
            dataKeys={dataKeys}
            rowDataKeys={rowDataKeys}
            onChange={(right) => onChange({ ...value, right })}
          />
        )}
        {remove}
      </div>

      {'options' in value && (
        <div className="fs-condition__options">
          <OptionsField
            id={id + '-options'}
            options={asList(value.options)}
            onCommit={(options) => onChange({ ...value, options })}
          />
        </div>
      )}

      {'conditions' in value && (
        <div className="fs-condition__nested" data-fs-removes="">
          {/*
           * Keyed by index: the only local state below is a draft that re-syncs
           * from props, and content keys would remount and drop focus on every
           * keystroke. Removal is covered in Properties.test.tsx.
           */}
          {asList(value.conditions).map((inner, index) => {
            const at = (position ? position + '.' : '') + String(index + 1)
            return (
              <ConditionEditor
                key={index}
                id={id + '-' + String(index)}
                subject={subject}
                position={at}
                group={word('condition.numbered', { subject, number: at })}
                value={inner}
                dataKeys={dataKeys}
                rowDataKeys={rowDataKeys}
                onChange={(next) =>
                  onChange({
                    ...value,
                    conditions: asList(value.conditions).map((c, i) => (i === index ? next : c)),
                  })
                }
                remove={
                  <RemoveButton
                    className="fs-condition__remove"
                    label={word('condition.remove', { subject, number: at })}
                    onClick={() =>
                      onChange({
                        ...value,
                        conditions: asList(value.conditions).filter((_, i) => i !== index),
                      })
                    }
                  />
                }
              />
            )
          })}
          <button
            type="button"
            disabled={rowDataKeys?.[0] === undefined && dataKeys[0] === undefined}
            onClick={() => {
              const seed =
                rowDataKeys?.[0] !== undefined
                  ? newCondition(rowDataKeys[0], 'row')
                  : dataKeys[0] !== undefined
                    ? newCondition(dataKeys[0])
                    : undefined
              if (!seed) return

              onChange({ ...value, conditions: [...asList(value.conditions), seed] })
            }}
          >
            <Say word={word('condition.add')} />
          </button>
        </div>
      )}

      {'condition' in value && (
        <div className="fs-condition__nested">
          <ConditionEditor
            id={id + '-inner'}
            subject={subject}
            position={position}
            group={word('condition.negated', {
              condition: group ?? word('condition.outer', { subject }),
            })}
            value={value.condition}
            dataKeys={dataKeys}
            rowDataKeys={rowDataKeys}
            onChange={(condition) => onChange({ ...value, condition })}
          />
        </div>
      )}
    </div>
  )
}
