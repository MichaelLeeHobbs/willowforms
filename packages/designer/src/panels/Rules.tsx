import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import type { FieldSchema, JsonValue, ValidationKey, ValidationRule } from '@willowforms/core'
import {
  DEFAULT_MESSAGES,
  isReadableRule,
  keyScopesFor,
  languagesOf,
  matchesFieldType,
  patternProblem,
} from '@willowforms/core'
import { choicesOf } from '../store.js'
import type { DesignerApi } from '../store.js'
import { TranslationEditor, translationKey } from './Binding.js'
import { ConditionEditor, emptyCondition, guardMode } from './ConditionEditor.js'
import { EvaluatorNote, evaluatorNoteId } from './EvaluatorNote.js'
import { RemoveButton } from './RemoveButton.js'

type Parameter = 'none' | 'number' | 'text' | 'expression' | 'field'

interface RuleDef {
  key: ValidationKey
  label: string
  parameter: Parameter
  hint?: string
}

const RULES: RuleDef[] = [
  { key: 'required', label: 'Required', parameter: 'none' },
  { key: 'minLength', label: 'Minimum length', parameter: 'number' },
  { key: 'maxLength', label: 'Maximum length', parameter: 'number' },
  { key: 'minItems', label: 'Minimum items', parameter: 'number' },
  { key: 'maxItems', label: 'Maximum items', parameter: 'number' },
  { key: 'min', label: 'Minimum', parameter: 'number' },
  { key: 'max', label: 'Maximum', parameter: 'number' },
  { key: 'matches', label: 'Matches field', parameter: 'field' },
  { key: 'after', label: 'After field', parameter: 'field' },
  { key: 'pattern', label: 'Pattern', parameter: 'text', hint: 'Regular expression' },
  { key: 'email', label: 'Email', parameter: 'none' },
  { key: 'url', label: 'URL', parameter: 'none' },
  { key: 'uuid', label: 'UUID', parameter: 'none' },
  {
    key: 'custom',
    label: 'Custom expression',
    parameter: 'expression',
    hint: 'JavaScript returning true when the value is valid',
  },
]

const BY_KEY = new Map(RULES.map((r) => [r.key, r]))

const FIELD_TYPES: FieldSchema['type'][] = [
  'string',
  'number',
  'boolean',
  'date',
  'array',
  'object',
  'file',
]

function makeRule(key: ValidationKey): ValidationRule {
  switch (key) {
    case 'minLength':
    case 'maxLength':
    case 'minItems':
    case 'maxItems':
    case 'min':
    case 'max':
      return { key, value: 0 }
    case 'pattern':
      return { key, value: '' }
    case 'matches':
    case 'after':
      return { key, field: '' }
    case 'custom':
      return { key, expression: '' }
    default:
      return { key }
  }
}

export interface RulesProps {
  api: DesignerApi
}

function keyOf(rule: unknown): string | undefined {
  if (!rule || typeof rule !== 'object') return undefined
  const key = (rule as { key?: unknown }).key
  return typeof key === 'string' ? key : undefined
}

function usable(rule: unknown): rule is ValidationRule {
  if (!isReadableRule(rule)) return false

  // Core fails every answer that is not empty under a pattern that is not text or a bound that is
  // not a finite number, and does not coerce.
  const value = (rule as { value?: unknown }).value
  if (keyOf(rule) === 'pattern') return typeof value === 'string'
  if (isNumeric(rule)) return typeof value === 'number' && Number.isFinite(value)

  return true
}

function unrecognisedName(rule: unknown): {
  known: string | undefined
  name: string
  shown: string | undefined
} {
  const key = keyOf(rule)
  const known = !isReadableRule(rule) ? undefined : BY_KEY.get(key as ValidationKey)?.label
  return {
    known,
    name: known ?? 'Unrecognised rule',
    shown: known === undefined && key ? key : undefined,
  }
}

function ruleName(rule: unknown): string {
  if (usable(rule)) return BY_KEY.get(rule.key)?.label ?? rule.key
  const { name, shown } = unrecognisedName(rule)
  return shown === undefined ? name : name + ' ' + shown
}

/** So no two Remove buttons read alike. A pasted key can already read like a number, as `x 1`. */
function ordinals(rules: unknown[]): (number | undefined)[] {
  const names = rules.map(ruleName)
  const taken = new Set(names)
  const last = new Map<string, number>()
  return names.map((name) => {
    if (names.indexOf(name) === names.lastIndexOf(name)) return undefined
    let ordinal = (last.get(name) ?? 0) + 1
    while (taken.has(numbered(name, ordinal))) ordinal++
    last.set(name, ordinal)
    return ordinal
  })
}

function numbered(name: string, ordinal: number | undefined): string {
  return ordinal === undefined ? name : name + ' ' + String(ordinal)
}

function messageKeyOf(rule: unknown): string | undefined {
  if (!rule || typeof rule !== 'object') return undefined
  const message = (rule as { message?: unknown }).message
  if (!message || typeof message !== 'object') return undefined
  const { kind, key } = message as { kind?: unknown; key?: unknown }
  return kind === 'i18n' && typeof key === 'string' ? key : undefined
}

/** A key no other rule of the field holds, so translating one rule's message leaves the others'. */
function messageSeed(
  nodeKey: string,
  rules: unknown[],
  ruleKey: string,
  ordinal: number | undefined,
): string {
  const held = new Set(rules.map(messageKeyOf))
  const base = translationKey(nodeKey, ruleKey + '_message')
  const seed = (n: number): string => (n === 1 ? base : base + '_' + String(n))
  let n = ordinal ?? 1
  while (held.has(seed(n))) n++
  return seed(n)
}

// The options editor's Value type choices, lower-cased and in its order.
const KINDS = ['text', 'number', 'yes / no', 'JSON']
const KIND_NAMES: Record<string, string> = { string: 'text', number: 'number', boolean: 'yes / no' }

// The note is the Data type select's description, read out on every focus.
const MAX_NAMED = 5

const kindOf = (value: JsonValue): string => KIND_NAMES[typeof value] ?? 'JSON'

function shown(value: JsonValue): string {
  if (typeof value === 'string') return '“' + value + '”'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return JSON.stringify(value)
}

function listed(words: string[]): string {
  return words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words.at(-1)
}

/** Each choice it names fails core's type check on submit, so its respondent is stuck. */
function refusedChoicesNote(
  type: FieldSchema['type'],
  choices: JsonValue[] | undefined,
): string | undefined {
  const refused = [...new Set(choices?.filter((c) => !matchesFieldType(type, c)).map(shown))]
  if (!choices || refused.length === 0) return undefined
  const present = new Set(choices.map(kindOf))
  const kinds = KINDS.filter((kind) => present.has(kind))
  const mix =
    kinds.length > 1 ? `The choices mix ${listed(kinds)}, so no data type accepts them all. ` : ''
  const who = refused.length > 1 ? 'one' : 'it'
  const named =
    refused.length > MAX_NAMED
      ? [...refused.slice(0, MAX_NAMED - 1), `${refused.length - MAX_NAMED + 1} more`]
      : refused
  return `${mix}The ${type} data type refuses ${listed(named)}: anyone who picks ${who} cannot submit the form.`
}

export function Rules({ api }: RulesProps): ReactNode {
  const idBase = useId()
  const node = api.selectedNode

  if (!node) {
    return <p className="fs-empty">Select a component to edit its validation.</p>
  }

  const schema = node.schema

  if (!schema) {
    return (
      <div className="fs-rules">
        <p className="fs-empty">
          <strong>{node.key}</strong> holds no form data, so it has nothing to validate. Layout and
          display components never appear in submitted data.
        </p>
      </div>
    )
  }

  /*
   * A host's document reaches this panel even when `validateDocument` rejects it (see `store.ts`).
   * An entry the panel cannot draw, object or not, is written back in place, since core fails
   * answers under it.
   */
  const stored = Array.isArray(schema.validations) ? schema.validations : []
  const write = (next: Partial<FieldSchema>): void =>
    api.setFieldSchema(node.key, { ...schema, ...next })
  const remove = (at: number): void => write({ validations: stored.filter((_, i) => i !== at) })

  const repeats = schema.type === 'array' && Array.isArray(node.children)
  const scopes = keyScopesFor(api.document.root, node.key)
  // A row's components are not choices, though a Progress among them carries a `value`.
  const refusedNote = repeats ? undefined : refusedChoicesNote(schema.type, choicesOf(node))
  const typeNote = repeats
    ? idBase + '-fs-field-type-note'
    : refusedNote && idBase + '-fs-field-type-refused'

  // A known rule the panel cannot draw counts as applied, so a second one is not offered.
  const used = new Set(stored.map(keyOf))
  const failsEmpty = stored.some((rule) => !isReadableRule(rule))
  const ordinal = ordinals(stored)
  // Every rule but `custom` is idempotent, so offering a second one is noise.
  const addable = RULES.filter((r) => r.key === 'custom' || !used.has(r.key))

  return (
    <div className="fs-rules">
      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-field-type'}>Data type</label>
        <select
          id={idBase + '-fs-field-type'}
          value={schema.type}
          onChange={(e) => write({ type: e.target.value as FieldSchema['type'] })}
          aria-describedby={typeNote}
        >
          {FIELD_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        {repeats && (
          <p id={idBase + '-fs-field-type-note'} className="fs-prop-row__hint">
            This component repeats its contents once per row because it holds a list. Changing the
            type away from <code>array</code> stops that, and any condition inside that reads
            &ldquo;this row&rdquo; will read nothing.
          </p>
        )}
        {refusedNote && (
          <p id={idBase + '-fs-field-type-refused'} className="fs-prop-row__hint">
            {refusedNote}
          </p>
        )}
      </div>

      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-auto-validate'}>Validate while typing</label>
        <input
          id={idBase + '-fs-auto-validate'}
          type="checkbox"
          checked={schema.autoValidate === true}
          onChange={(e) => write({ autoValidate: e.target.checked })}
        />
      </div>

      <h3 className="fs-rules__heading">
        Rules <span className="fs-rules__count">{stored.length}</span>
      </h3>

      {stored.length === 0 ? (
        <p className="fs-empty">No rules yet. This field accepts any value.</p>
      ) : (
        <ul className="fs-rules__list">
          {stored.map((rule, at) =>
            usable(rule) ? (
              <RuleRow
                key={rule.key + ':' + String(at)}
                rule={rule}
                index={at}
                ordinal={ordinal[at]}
                onChange={(next) =>
                  write({ validations: stored.map((r, i) => (i === at ? next : r)) })
                }
                onRemove={() => remove(at)}
                dataKeys={scopes.form}
                rowDataKeys={scopes.row}
                messageKey={messageSeed(node.key, stored, rule.key, ordinal[at])}
                languages={languagesOf(api.document)}
                defaultLanguage={api.document.defaultLanguage}
                translations={api.document.translations}
                onTranslate={api.setTranslation}
                batch={api.batch}
              />
            ) : (
              <UnrecognisedRow
                key={'unrecognised:' + String(at)}
                rule={rule}
                ordinal={ordinal[at]}
                onRemove={() => remove(at)}
              />
            ),
          )}
        </ul>
      )}

      {!used.has('required') && stored.length > 0 && !failsEmpty && (
        <p className="fs-rules__note">
          Without a <strong>Required</strong> rule this field stays valid while empty. Every other
          rule passes on an empty value.
        </p>
      )}

      <div className="fs-rules__add">
        <label className="fs-visually-hidden" htmlFor={idBase + '-fs-add-rule'}>
          Add a rule
        </label>
        <select
          id={idBase + '-fs-add-rule'}
          value=""
          onChange={(e) => {
            const key = e.target.value as ValidationKey
            if (!key) return
            if (key === 'matches' || key === 'after') {
              const rowField = scopes.row?.[0]
              const formField = scopes.form[0] ?? ''
              write({
                validations: [
                  ...stored,
                  rowField ? { key, field: rowField, scope: 'row' } : { key, field: formField },
                ],
              })
              return
            }
            write({ validations: [...stored, makeRule(key)] })
          }}
        >
          <option value="">Add a rule…</option>
          {addable.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

function UnrecognisedRow({
  rule,
  ordinal,
  onRemove,
}: {
  rule: unknown
  ordinal: number | undefined
  onRemove: () => void
}): ReactNode {
  const nameId = useId()
  const { known, name, shown } = unrecognisedName(rule)
  const when =
    !!rule && typeof rule === 'object' && (rule as { when?: unknown }).when !== undefined
      ? ' while it applies'
      : ''

  return (
    <li className="fs-rule">
      <div role="group" aria-labelledby={nameId}>
        <div className="fs-rule__head">
          <span id={nameId} className="fs-rule__name">
            {name}
            {shown !== undefined && (
              <>
                {' '}
                <code>{shown}</code>
              </>
            )}
            {ordinal !== undefined && ' ' + String(ordinal)}
          </span>
          <RemoveButton
            className="fs-rule__remove"
            name={numbered(ruleName(rule), ordinal)}
            onClick={onRemove}
          />
        </div>
        <p className="fs-rule__note">
          {known === undefined
            ? `Every answer fails this rule${when}, because the form cannot read it. Remove it, or correct it in Form JSON.`
            : `Every answer that is not empty fails this rule${when}, because its value cannot be read. Remove it and add it again.`}
        </p>
      </div>
    </li>
  )
}

type NumericRule = Extract<
  ValidationRule,
  { key: 'minLength' | 'maxLength' | 'minItems' | 'maxItems' | 'min' | 'max' }
>

function isNumeric(rule: ValidationRule): rule is NumericRule {
  return (
    rule.key === 'minLength' ||
    rule.key === 'maxLength' ||
    rule.key === 'minItems' ||
    rule.key === 'maxItems' ||
    rule.key === 'min' ||
    rule.key === 'max'
  )
}

interface RuleRowProps {
  rule: ValidationRule
  index: number
  ordinal: number | undefined
  onChange: (rule: ValidationRule) => void
  onRemove: () => void
  dataKeys: string[]
  rowDataKeys?: string[] | undefined
  messageKey: string
  languages: ReturnType<typeof languagesOf>
  defaultLanguage: string
  translations: Record<string, Record<string, string>>
  onTranslate: (language: string, key: string, text: string) => void
  batch: (run: () => void) => void
}

/**
 * A draft committed on blur: written straight through, `Number('')` is 0, and
 * refusing `''` would stop the controlled box from being cleared to retype.
 */
function NumberField({
  id,
  value,
  onCommit,
}: {
  id: string
  value: number
  onCommit: (next: number) => void
}): ReactNode {
  const text = String(value)
  const [draft, setDraft] = useState(text)
  const [committed, setCommitted] = useState(text)

  if (text !== committed) {
    setCommitted(text)
    setDraft(text)
  }

  const commit = (): void => {
    const next = Number(draft)
    if (draft.trim() === '' || !Number.isFinite(next)) {
      setDraft(text)
      return
    }

    setCommitted(String(next))
    setDraft(String(next))
    onCommit(next)
  }

  return (
    <input
      id={id}
      type="number"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commit()
        }
        if (e.key === 'Escape') setDraft(text)
      }}
    />
  )
}

function RuleRow({
  rule,
  index,
  ordinal,
  onChange,
  onRemove,
  dataKeys,
  rowDataKeys,
  messageKey,
  languages,
  defaultLanguage,
  translations,
  onTranslate,
  batch,
}: RuleRowProps): ReactNode {
  const idBase = useId()
  const def = BY_KEY.get(rule.key)
  const id = idBase + '-fs-rule-' + String(index)
  const label = numbered(ruleName(rule), ordinal)

  return (
    <li className="fs-rule">
      <div role="group" aria-labelledby={id + '-name'}>
        <div className="fs-rule__head">
          <span id={id + '-name'} className="fs-rule__name">
            {label}
          </span>
          <RemoveButton className="fs-rule__remove" name={label} onClick={onRemove} />
        </div>

        {isNumeric(rule) && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-value'}>Value</label>
            <NumberField
              id={id + '-value'}
              value={rule.value}
              onCommit={(next) => onChange({ ...rule, value: next })}
            />
          </div>
        )}

        {rule.key === 'pattern' && (
          <div className="fs-prop-row">
            {}
            <label htmlFor={id + '-value'}>{def?.hint ?? 'Value'}</label>
            <input
              id={id + '-value'}
              type="text"
              value={rule.value}
              aria-invalid={rule.key === 'pattern' && patternProblem(rule.value) ? true : undefined}
              aria-describedby={
                rule.key === 'pattern' && patternProblem(rule.value)
                  ? id + '-value-error'
                  : undefined
              }
              onChange={(e) => onChange({ ...rule, value: e.target.value })}
            />
            {}
            {rule.key === 'pattern' && patternProblem(rule.value) ? (
              <p id={id + '-value-error'} className="fs-prop-row__error" role="alert">
                {patternProblem(rule.value)}
              </p>
            ) : null}
          </div>
        )}

        {rule.key === 'custom' && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-expression'}>Expression</label>
            <textarea
              id={id + '-expression'}
              aria-describedby={evaluatorNoteId(id + '-expression')}
              rows={2}
              placeholder={def?.hint}
              value={rule.expression}
              onChange={(e) => onChange({ ...rule, expression: e.target.value })}
            />
            <EvaluatorNote
              fieldId={id + '-expression'}
              withoutEvaluator="the rule passes rather than throwing, so it never fails a form on its own."
            />
          </div>
        )}

        {(rule.key === 'matches' || rule.key === 'after') && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-field'}>Compare with</label>
            <select
              id={id + '-field'}
              value={(rule.scope ?? 'form') + ':' + rule.field}
              onChange={(event) => {
                const separator = event.target.value.indexOf(':')
                const scope = event.target.value.slice(0, separator) as 'form' | 'row'
                const field = event.target.value.slice(separator + 1)
                if (scope === 'row') {
                  onChange({ ...rule, field, scope })
                } else {
                  const { scope: _scope, ...rest } = rule
                  onChange({ ...rest, field })
                }
              }}
            >
              <option value="form:">Choose a field…</option>
              {dataKeys.map((key) => (
                <option key={'form:' + key} value={'form:' + key}>
                  Form: {key}
                </option>
              ))}
              {rowDataKeys?.map((key) => (
                <option key={'row:' + key} value={'row:' + key}>
                  This row: {key}
                </option>
              ))}
            </select>
          </div>
        )}

        <RuleMessage
          id={id + '-message'}
          rule={rule}
          messageKey={messageKey}
          languages={languages}
          defaultLanguage={defaultLanguage}
          translations={translations}
          onTranslate={onTranslate}
          batch={batch}
          onChange={onChange}
        />

        <RuleGuard
          id={id + '-when'}
          label={label}
          rule={rule}
          dataKeys={dataKeys}
          rowDataKeys={rowDataKeys}
          onChange={onChange}
        />
      </div>
    </li>
  )
}

function RuleMessage({
  id,
  rule,
  messageKey,
  languages,
  defaultLanguage,
  translations,
  onTranslate,
  batch,
  onChange,
}: Pick<
  RuleRowProps,
  | 'messageKey'
  | 'languages'
  | 'defaultLanguage'
  | 'translations'
  | 'onTranslate'
  | 'batch'
  | 'onChange'
> & {
  id: string
  rule: ValidationRule
}): ReactNode {
  const message = rule.message
  const mode =
    message === undefined
      ? 'default'
      : typeof message === 'string' || message.kind === 'static'
        ? 'custom'
        : message.kind === 'i18n'
          ? 'i18n'
          : 'other'

  const setMessage = (next: ValidationRule['message']): void => {
    if (next !== undefined) {
      onChange({ ...rule, message: next })
      return
    }
    const { message: _removed, ...rest } = rule
    onChange(rest)
  }

  const custom =
    typeof message === 'string'
      ? message
      : message?.kind === 'static' && typeof message.value === 'string'
        ? message.value
        : ''

  return (
    <div
      className={'fs-prop-row' + (mode === 'custom' || mode === 'i18n' ? ' fs-prop-row--wide' : '')}
    >
      <label htmlFor={id + '-mode'}>Message</label>
      <div className="fs-prop-row__control">
        <select
          id={id + '-mode'}
          value={mode}
          onChange={(event) => {
            if (event.target.value === 'default') setMessage(undefined)
            if (event.target.value === 'custom') {
              setMessage({ kind: 'static', value: DEFAULT_MESSAGES[rule.key] })
            }
            if (event.target.value === 'i18n') {
              setMessage({ kind: 'i18n', key: messageKey })
            }
          }}
        >
          <option value="default">Default</option>
          <option value="custom">Custom text</option>
          <option value="i18n">Translation</option>
          {mode === 'other' && <option value="other">Unrecognised message</option>}
        </select>

        {mode === 'custom' && (
          <input
            id={id}
            aria-label="Custom message"
            type="text"
            placeholder={DEFAULT_MESSAGES[rule.key]}
            value={custom}
            onChange={(event) => {
              if (event.target.value) setMessage({ kind: 'static', value: event.target.value })
              else setMessage(undefined)
            }}
          />
        )}

        {message && typeof message !== 'string' && message.kind === 'i18n' && (
          <TranslationEditor
            id={id}
            value={message}
            languages={languages}
            defaultLanguage={defaultLanguage}
            translations={translations}
            onChange={setMessage}
            onTranslate={onTranslate}
            batch={batch}
          />
        )}
      </div>
    </div>
  )
}

function RuleGuard({
  id,
  label,
  rule,
  dataKeys,
  rowDataKeys,
  onChange,
}: {
  id: string
  label: string
  rule: ValidationRule
  dataKeys: string[]
  rowDataKeys?: string[] | undefined
  onChange: (rule: ValidationRule) => void
}): ReactNode {
  const when = rule.when
  const mode = guardMode(when)

  const setWhen = (next: ValidationRule['when']): void => {
    if (next !== undefined) {
      onChange({ ...rule, when: next })
      return
    }
    const { when: _removed, ...rest } = rule
    onChange(rest)
  }

  return (
    <div
      className={
        'fs-prop-row' + (mode === 'condition' || mode === 'computed' ? ' fs-prop-row--wide' : '')
      }
    >
      <label htmlFor={id}>Apply when</label>
      <div className="fs-prop-row__control">
        <select
          id={id}
          value={mode}
          onChange={(event) => {
            const next = event.target.value
            if (next === 'always') return setWhen(undefined)
            if (next === 'never') return setWhen({ kind: 'static', value: false })
            if (next === 'computed') return setWhen({ kind: 'computed', expression: '' })
            if (next !== 'condition') return

            const rowKey = rowDataKeys?.[0]
            const formKey = dataKeys[0]
            if (rowKey) setWhen({ kind: 'condition', condition: emptyCondition(rowKey, 'row') })
            else if (formKey) setWhen({ kind: 'condition', condition: emptyCondition(formKey) })
          }}
        >
          <option value="always">Always</option>
          <option value="never">Never</option>
          <option value="condition" disabled={(rowDataKeys?.length ?? 0) + dataKeys.length === 0}>
            A condition
          </option>
          <option value="computed">An expression</option>
          {mode === 'other' && <option value="other">Always (unrecognised guard)</option>}
        </select>

        {when?.kind === 'condition' && (
          <ConditionEditor
            id={id + '-condition'}
            subject={label}
            value={when.condition}
            dataKeys={dataKeys}
            rowDataKeys={rowDataKeys}
            onChange={(condition) => setWhen({ kind: 'condition', condition })}
          />
        )}

        {when?.kind === 'computed' && (
          <>
            <textarea
              id={id + '-computed'}
              aria-label="Guard expression"
              aria-describedby={evaluatorNoteId(id + '-computed')}
              rows={2}
              value={when.expression}
              onChange={(event) => setWhen({ kind: 'computed', expression: event.target.value })}
            />
            <EvaluatorNote
              fieldId={id + '-computed'}
              withoutEvaluator="the rule is skipped, so it never fails a form."
            />
          </>
        )}
      </div>
    </div>
  )
}
