import { useContext, useId } from 'react'
import type { ReactNode } from 'react'
import type {
  ComponentNode,
  FieldSchema,
  JsonValue,
  PropSchema,
  PropValue,
  ValidationKey,
  ValidationRule,
} from '@willowforms/core'
import type { KeyScopes } from '@willowforms/core/internal'
import {
  DEFAULT_MESSAGES,
  dataKeyOf,
  findNode,
  isEmpty,
  languagesOf,
  matchesFieldType,
  patternProblem,
  schemaPattern,
} from '@willowforms/core'
import { isReadableRule, keyScopesFor, pathTo } from '@willowforms/core/internal'
import { optionValuesOf } from '../store.js'
import type { DesignerApi } from '../store.js'
import { encodeRef, useAnswerName } from './answers.js'
import type { AnswerScope } from './answers.js'
import { translationKey } from './Binding.js'
import { PropRow, withoutOwn } from './Properties.js'
import { FIELD_TYPE_NAMES } from './names.js'
import { RawEditing, ReadOnlyNote } from './rawEditing.js'
import { numbered, ordinals } from './text.js'
import { freshKey, keysInUse } from './translations.js'
import { DraftInput } from './DraftInput.js'
import { GuardRow } from './GuardRow.js'
import { EvaluatorNote, evaluatorNoteId } from './EvaluatorNote.js'
import { RemoveButton } from './RemoveButton.js'
import { word } from '../words/words.js'

type Parameter = 'none' | 'number' | 'text' | 'expression' | 'field'

interface RuleDef {
  key: ValidationKey
  label: string
  parameter: Parameter
  hint?: string
  /** The data types docs/spec/08-validation.md applies it to. Absent: every one. */
  types?: FieldSchema['type'][]
}

const NOT_EXPORTED =
  "Exported JSON Schema cannot read this pattern's syntax, so it leaves the pattern out. Write it in syntax RE2 and every JavaScript engine read, such as \\p{L} for \\pL, [Aa] for (?i)a or (?i:a), and $ for \\z."

const RULES: RuleDef[] = [
  { key: 'required', label: 'Required', parameter: 'none' },
  { key: 'minLength', label: 'Minimum length', parameter: 'number', types: ['string', 'array'] },
  { key: 'maxLength', label: 'Maximum length', parameter: 'number', types: ['string', 'array'] },
  { key: 'minItems', label: 'Minimum items', parameter: 'number', types: ['array'] },
  { key: 'maxItems', label: 'Maximum items', parameter: 'number', types: ['array'] },
  { key: 'min', label: 'Minimum', parameter: 'number', types: ['number'] },
  { key: 'max', label: 'Maximum', parameter: 'number', types: ['number'] },
  { key: 'matches', label: 'Matches field', parameter: 'field' },
  {
    key: 'after',
    label: 'After field',
    parameter: 'field',
    types: ['string', 'date', 'number'],
  },
  {
    key: 'pattern',
    label: 'Pattern',
    parameter: 'text',
    hint: 'Regular expression',
    types: ['string'],
  },
  { key: 'email', label: 'Email', parameter: 'none', types: ['string'] },
  { key: 'url', label: 'URL', parameter: 'none', types: ['string'] },
  { key: 'uuid', label: 'UUID', parameter: 'none', types: ['string'] },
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

const UNLISTED = '(unlisted)'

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
function refusedOptionsNote(
  type: FieldSchema['type'],
  values: JsonValue[] | undefined,
): string | undefined {
  const refused = [...new Set(values?.filter((c) => !matchesFieldType(type, c)).map(shown))]
  if (!values || refused.length === 0) return undefined
  const present = new Set(values.map(kindOf))
  const kinds = KINDS.filter((kind) => present.has(kind))
  const mix =
    kinds.length > 1 ? `The choices mix ${listed(kinds)}, so no data type accepts them all. ` : ''
  const who = refused.length > 1 ? 'one' : 'it'
  const name = FIELD_TYPES.includes(type) ? FIELD_TYPE_NAMES[type] : type
  const named =
    refused.length > MAX_NAMED
      ? [...refused.slice(0, MAX_NAMED - 1), `${refused.length - MAX_NAMED + 1} more`]
      : refused
  return `${mix}The ${name} data type refuses ${listed(named)}: anyone who picks ${who} cannot submit the form.`
}

export function Rules({ api }: RulesProps): ReactNode {
  const idBase = useId()
  const rawEditing = useContext(RawEditing)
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
  const refusedNote = repeats ? undefined : refusedOptionsNote(schema.type, optionValuesOf(node))
  const typeNote = repeats
    ? idBase + '-fs-field-type-note'
    : refusedNote && idBase + '-fs-field-type-refused'

  // A known rule the panel cannot draw counts as applied, so a second one is not offered.
  const used = new Set(stored.map(keyOf))
  const failsEmpty = stored.some((rule) => !isReadableRule(rule))
  const ordinal = ordinals(stored.map(ruleName))
  const taken = keysInUse(api.document)
  // Every rule but `custom` is idempotent, so offering a second one is noise.
  const addable = RULES.filter((r) => (r.key === 'custom' ? rawEditing : !used.has(r.key)))
  const typeListed = FIELD_TYPES.includes(schema.type)
  const suits = (r: RuleDef): boolean => !typeListed || !r.types || r.types.includes(schema.type)
  const unsuited = addable.filter((r) => !suits(r))

  // Compared with itself, After never passes and Matches never fails. Its answer goes to the
  // nearest scope, so in a row the form may hold a different answer of the same name.
  const comparable: KeyScopes = scopes.row
    ? { form: scopes.form, row: withoutOwn(scopes.row, node) }
    : { form: withoutOwn(scopes.form, node) }
  // A list never equals or follows an answer inside it.
  const around = answersAround(api.document.root, node.key)
  const firstCompared = firstOf({
    ...comparable,
    form: comparable.form.filter((dataKey) => !around.has(dataKey)),
  })
  const ruleOption = ({ key, label }: RuleDef): ReactNode => {
    const lacksField = isComparison(key) && !firstCompared
    return (
      <option key={key} value={key} disabled={lacksField}>
        {label + (lacksField ? ' (needs another field)' : '')}
      </option>
    )
  }

  return (
    <div className="fs-rules" data-fs-removes="">
      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-field-type'}>Data type</label>
        <select
          id={idBase + '-fs-field-type'}
          value={typeListed ? schema.type : UNLISTED}
          onChange={(e) => write({ type: e.target.value as FieldSchema['type'] })}
          aria-describedby={typeNote}
        >
          {!typeListed && (
            <option value={UNLISTED}>
              {schema.type === undefined ? '(none)' : 'Other: ' + String(schema.type)}
            </option>
          )}
          {FIELD_TYPES.map((type) => (
            <option key={type} value={type}>
              {FIELD_TYPE_NAMES[type]}
            </option>
          ))}
        </select>
        {repeats && (
          <p id={idBase + '-fs-field-type-note'} className="fs-prop-row__hint">
            This component repeats its contents once per row because it holds a list. Changing the
            type away from List stops that, and any condition inside that reads &ldquo;this
            row&rdquo; will read nothing.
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
                comparable={comparable}
                componentKey={node.key}
                taken={taken}
                messageKey={freshKey(
                  translationKey(node.key, rule.key + '_message'),
                  taken,
                  ordinal[at],
                )}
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
          data-fs-add=""
          value=""
          onChange={(e) => {
            const key = e.target.value as ValidationKey
            if (!key) return
            if (isComparison(key)) {
              if (firstCompared) write({ validations: [...stored, { key, ...firstCompared }] })
              return
            }
            write({ validations: [...stored, makeRule(key)] })
          }}
        >
          <option value="">Add a rule…</option>
          {addable.filter(suits).map(ruleOption)}
          {unsuited.length > 0 && (
            <optgroup label="For other data types">{unsuited.map(ruleOption)}</optgroup>
          )}
        </select>
      </div>
    </div>
  )
}

function firstOf({ form, row }: KeyScopes): { field: string; scope?: 'row' } | undefined {
  const [inRow] = row ?? []
  if (inRow !== undefined) return { field: inRow, scope: 'row' }
  return form[0] === undefined ? undefined : { field: form[0] }
}

function answersAround(root: ComponentNode, key: string): Set<string> {
  return new Set(
    pathTo(root, key)
      .slice(0, -1)
      .flatMap((at) => findNode(root, at) ?? [])
      .filter((node) => node.schema)
      .map(dataKeyOf),
  )
}

function isComparison(key: ValidationKey): key is 'matches' | 'after' {
  return key === 'matches' || key === 'after'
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
  const rawEditing = useContext(RawEditing)
  const { known, name, shown } = unrecognisedName(rule)
  const guardClause =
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
            label={word('rule.remove', { rule: numbered(ruleName(rule), ordinal) })}
            onClick={onRemove}
          />
        </div>
        <p className="fs-rule__note">
          {known === undefined
            ? `Every answer fails this rule${guardClause}, because the form cannot read it. Remove it${rawEditing ? ', or correct it in Form JSON' : ''}.`
            : `Every answer that is not empty fails this rule${guardClause}, because its value cannot be read. Remove it and add it again.`}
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
  /** What Matches and After are offered: `dataKeys` and `rowDataKeys` without the field's own. */
  comparable: KeyScopes
  componentKey: string
  taken: ReadonlySet<string>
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
  return (
    <DraftInput
      id={id}
      type="number"
      value={String(value)}
      normalize={(draft) => (isNumber(draft) ? String(Number(draft)) : draft)}
      onCommit={(draft) => {
        if (!isNumber(draft)) return { ok: false, reason: '' }
        onCommit(Number(draft))
        return { ok: true }
      }}
    />
  )
}

const isNumber = (text: string): boolean => text.trim() !== '' && Number.isFinite(Number(text))

function RuleRow({
  rule,
  index,
  ordinal,
  onChange,
  onRemove,
  dataKeys,
  rowDataKeys,
  comparable,
  componentKey,
  taken,
  messageKey,
  languages,
  defaultLanguage,
  translations,
  onTranslate,
  batch,
}: RuleRowProps): ReactNode {
  const idBase = useId()
  const readOnly = !useContext(RawEditing)
  const def = BY_KEY.get(rule.key)
  const id = idBase + '-fs-rule-' + String(index)
  const label = numbered(ruleName(rule), ordinal)
  const problem = rule.key === 'pattern' ? patternProblem(rule.value) : undefined
  const unread = rule.key === 'pattern' && !problem && schemaPattern(rule.value) === undefined

  return (
    <li className="fs-rule">
      <div role="group" aria-labelledby={id + '-name'}>
        <div className="fs-rule__head">
          <span id={id + '-name'} className="fs-rule__name">
            {label}
          </span>
          <RemoveButton
            className="fs-rule__remove"
            label={word('rule.remove', { rule: label })}
            onClick={onRemove}
          />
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
            <label htmlFor={id + '-value'}>{def?.hint ?? 'Value'}</label>
            <input
              id={id + '-value'}
              type="text"
              value={rule.value}
              aria-invalid={problem ? true : undefined}
              aria-describedby={
                problem ? id + '-value-error' : unread ? id + '-value-export' : undefined
              }
              onChange={(e) => onChange({ ...rule, value: e.target.value })}
            />
            {problem ? (
              <p id={id + '-value-error'} className="fs-prop-row__error" role="alert">
                {problem}
              </p>
            ) : unread ? (
              <p id={id + '-value-export'} className="fs-prop-row__hint">
                {NOT_EXPORTED}
              </p>
            ) : null}
          </div>
        )}

        {rule.key === 'custom' && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-expression'}>Expression</label>
            <textarea
              id={id + '-expression'}
              aria-describedby={
                evaluatorNoteId(id + '-expression') + (readOnly ? ' ' + id + '-read-only' : '')
              }
              readOnly={readOnly}
              rows={2}
              placeholder={def?.hint}
              value={rule.expression}
              onChange={(e) => onChange({ ...rule, expression: e.target.value })}
            />
            <EvaluatorNote
              fieldId={id + '-expression'}
              withoutEvaluator="the rule passes rather than throwing, so it never fails a form on its own."
            />
            {readOnly && <ReadOnlyNote id={id + '-read-only'} what="expressions" />}
          </div>
        )}

        {(rule.key === 'matches' || rule.key === 'after') && (
          <CompareWith id={id + '-field'} rule={rule} comparable={comparable} onChange={onChange} />
        )}

        <RuleMessage
          rule={rule}
          componentKey={componentKey}
          taken={taken}
          messageKey={messageKey}
          languages={languages}
          defaultLanguage={defaultLanguage}
          translations={translations}
          onTranslate={onTranslate}
          batch={batch}
          onChange={onChange}
        />

        <GuardRow
          label="Apply when"
          subject={label}
          unrecognised="Always (unrecognised guard)"
          expressionLabel="Guard"
          withoutEvaluator="the rule is skipped, so it never fails a form."
          value={rule.when}
          dataKeys={dataKeys}
          rowDataKeys={rowDataKeys}
          onChange={(guard) => {
            if (guard !== undefined) return onChange({ ...rule, when: guard })
            const { when: _removed, ...rest } = rule
            onChange(rest)
          }}
        />
      </div>
    </li>
  )
}

function CompareWith({
  id,
  rule,
  comparable,
  onChange,
}: {
  id: string
  rule: Extract<ValidationRule, { key: 'matches' | 'after' }>
  comparable: KeyScopes
  onChange: (rule: ValidationRule) => void
}): ReactNode {
  const answerName = useAnswerName()
  const scope: AnswerScope = rule.scope === 'row' ? 'row' : 'form'
  // A host's document can hold anything here, and React throws on an object it is given to draw.
  const field = typeof rule.field === 'string' ? rule.field : ''
  const listed = scope === 'row' ? (comparable.row ?? []) : comparable.form
  const option = (of: AnswerScope, key: string): ReactNode => (
    <option key={encodeRef(of, key)} value={encodeRef(of, key)}>
      {of === 'row' ? 'This row' : 'Form'}: {answerName(of, key)}
    </option>
  )

  return (
    <div className="fs-prop-row">
      <label htmlFor={id}>Compare with</label>
      <select
        id={id}
        value={encodeRef(scope, field)}
        onChange={(event) => {
          const separator = event.target.value.indexOf(':')
          const chosen = event.target.value.slice(separator + 1)
          if (event.target.value.slice(0, separator) === 'row') {
            onChange({ ...rule, field: chosen, scope: 'row' })
          } else {
            const { scope: _scope, ...rest } = rule
            onChange({ ...rest, field: chosen })
          }
        }}
      >
        <option value="form:">Choose a field…</option>
        {field && !listed.includes(field) && option(scope, field)}
        {comparable.form.map((key) => option('form', key))}
        {comparable.row?.map((key) => option('row', key))}
      </select>
    </div>
  )
}

const MESSAGE: PropSchema = {
  name: 'message',
  label: 'Message',
  editor: 'string',
  localizable: true,
  computable: false,
}

/** Core reads an empty or blank message as the default, so the row shows it unset. */
function messageValue(message: ValidationRule['message']): PropValue | undefined {
  if (typeof message === 'string')
    return isEmpty(message) ? undefined : { kind: 'static', value: message }
  return message?.kind === 'static' && isEmpty(message.value) ? undefined : message
}

function RuleMessage({
  rule,
  componentKey,
  taken,
  messageKey,
  languages,
  defaultLanguage,
  translations,
  onTranslate,
  batch,
  onChange,
}: Pick<
  RuleRowProps,
  | 'componentKey'
  | 'taken'
  | 'messageKey'
  | 'languages'
  | 'defaultLanguage'
  | 'translations'
  | 'onTranslate'
  | 'batch'
  | 'onChange'
> & { rule: ValidationRule }): ReactNode {
  return (
    <PropRow
      schema={MESSAGE}
      value={messageValue(rule.message)}
      defaultValue={undefined}
      placeholder={DEFAULT_MESSAGES[rule.key]}
      componentKey={componentKey}
      taken={taken}
      translationSeed={messageKey}
      dataKeys={[]}
      languages={languages}
      defaultLanguage={defaultLanguage}
      translations={translations}
      onTranslate={onTranslate}
      batch={batch}
      onChange={(next) => {
        if (next !== undefined && !(next.kind === 'static' && isEmpty(next.value))) {
          onChange({ ...rule, message: next })
          return
        }
        const { message: _removed, ...rest } = rule
        onChange(rest)
      }}
    />
  )
}
