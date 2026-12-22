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
  schemaPattern,
} from '@willowforms/core'
import { isReadableRule, keyScopesFor, pathTo, whyPatternRefused } from '@willowforms/core/internal'
import { optionValuesOf } from '../store.js'
import type { DesignerApi } from '../store.js'
import { encodeRef, useAnswerName } from './answers.js'
import type { AnswerScope } from './answers.js'
import { translationKey } from './Binding.js'
import { PropRow, withoutOwn } from './Properties.js'
import { FIELD_TYPE_NAMES } from './names.js'
import { RawEditing, ReadOnlyNote } from './rawEditing.js'
import { numberedWord, ordinals } from './text.js'
import { freshKey, keysInUse } from './translations.js'
import { DraftInput } from './DraftInput.js'
import { GuardRow } from './GuardRow.js'
import { EvaluatorNote, evaluatorNoteId } from './EvaluatorNote.js'
import { RemoveButton } from './RemoveButton.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word, wordOf } from '../words/words.js'
import type { Message, Word } from '../words/words.js'

type Parameter = 'none' | 'number' | 'text' | 'expression' | 'field'

interface RuleDef {
  key: ValidationKey
  parameter: Parameter
  /** The data types docs/spec/08-validation.md applies it to. Absent: every one. */
  types?: FieldSchema['type'][]
}

const RULES: RuleDef[] = [
  { key: 'required', parameter: 'none' },
  { key: 'minLength', parameter: 'number', types: ['string', 'array'] },
  { key: 'maxLength', parameter: 'number', types: ['string', 'array'] },
  { key: 'minItems', parameter: 'number', types: ['array'] },
  { key: 'maxItems', parameter: 'number', types: ['array'] },
  { key: 'min', parameter: 'number', types: ['number'] },
  { key: 'max', parameter: 'number', types: ['number'] },
  { key: 'matches', parameter: 'field' },
  {
    key: 'after',
    parameter: 'field',
    types: ['string', 'date', 'number'],
  },
  {
    key: 'pattern',
    parameter: 'text',
    types: ['string'],
  },
  { key: 'email', parameter: 'none', types: ['string'] },
  { key: 'url', parameter: 'none', types: ['string'] },
  { key: 'uuid', parameter: 'none', types: ['string'] },
  {
    key: 'custom',
    parameter: 'expression',
  },
]

const KNOWN = new Set<string | undefined>(RULES.map((r) => r.key))
const isKnown = (key: string | undefined): key is ValidationKey => KNOWN.has(key)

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

/** Whether the panel knows the rule, though it cannot draw it. */
const isNamed = (rule: unknown): boolean => isReadableRule(rule) && isKnown(keyOf(rule))

function ruleName(rule: unknown): Word {
  const key = keyOf(rule)
  if (isReadableRule(rule) && isKnown(key)) return word(`ruleName.${key}`)
  return key ? word('ruleName.unrecognisedNamed', { rule: key }) : word('ruleName.unrecognised')
}

// The options editor's Value type choices, in its order.
const KINDS = ['string', 'number', 'boolean', 'object'] as const
type Kind = (typeof KINDS)[number]
const KIND_NAMES: Record<Kind, Word> = {
  string: word('dataType.mixText'),
  number: word('dataType.mixNumber'),
  boolean: word('dataType.mixYesNo'),
  object: word('dataType.mixJson'),
}

// The note is the Data type select's description, read out on every focus.
const MAX_NAMED = 5

function optionName(value: JsonValue): string | Word {
  if (typeof value === 'string') return word('quote.text', { text: value })
  if (typeof value === 'boolean') return word(value ? 'answer.yes' : 'answer.no')
  return JSON.stringify(value)
}

/** Each choice it names fails core's type check on submit, so its respondent is stuck. */
function refusedOptionsNote(
  type: FieldSchema['type'],
  values: JsonValue[] | undefined,
): Message | undefined {
  const refused = [
    ...new Map(
      values
        ?.filter((option) => !matchesFieldType(type, option))
        .map((option) => [JSON.stringify(option), optionName(option)]),
    ).values(),
  ]
  const [first] = refused
  if (!values || first === undefined) return undefined
  const present = new Set<string>(values.map((value) => typeof value))
  const kinds = KINDS.filter((kind) => present.has(kind)).map((kind) => KIND_NAMES[kind])
  const name = FIELD_TYPES.includes(type) ? FIELD_TYPE_NAMES[type] : String(type)
  const named =
    refused.length > MAX_NAMED
      ? [
          ...refused.slice(0, MAX_NAMED - 1),
          word('dataType.moreChoices', { count: refused.length - MAX_NAMED + 1 }),
        ]
      : refused
  const refuses =
    refused.length > 1
      ? word('dataType.refusesSeveral', { type: name, choices: { allOf: named } })
      : word('dataType.refusesOne', { type: name, choice: first })
  return kinds.length > 1
    ? [word('dataType.choicesMixed', { kinds: { allOf: kinds } }), ' ', refuses]
    : refuses
}

export function Rules({ api }: RulesProps): ReactNode {
  const { say } = useWording()
  const idBase = useId()
  const rawEditing = useContext(RawEditing)
  const node = api.selectedNode

  if (!node) {
    return (
      <p className="fs-empty">
        <Say word={word('rules.noSelection')} />
      </p>
    )
  }

  const schema = node.schema

  if (!schema) {
    return (
      <div className="fs-rules">
        <p className="fs-empty">
          <Say
            word={word('rules.noData', { component: node.key })}
            wrap={{ component: 'strong' }}
          />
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
  const ordinal = ordinals(stored.map((rule) => say(ruleName(rule))))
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
  const ruleOption = ({ key }: RuleDef): ReactNode => {
    const lacksField = isComparison(key) && !firstCompared
    const rule = word(`ruleName.${key}`)
    return (
      <WordOption
        key={key}
        value={key}
        disabled={lacksField}
        word={lacksField ? word('rules.needsField', { rule }) : rule}
      />
    )
  }

  return (
    <div className="fs-rules" data-fs-removes="">
      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-field-type'}>
          <Say word={word('dataType.label')} />
        </label>
        <select
          id={idBase + '-fs-field-type'}
          value={typeListed ? schema.type : UNLISTED}
          onChange={(e) => write({ type: e.target.value as FieldSchema['type'] })}
          aria-describedby={typeNote}
        >
          {!typeListed && (
            <WordOption
              value={UNLISTED}
              word={
                schema.type === undefined
                  ? word('dataType.none')
                  : word('dataType.other', { type: String(schema.type) })
              }
            />
          )}
          {FIELD_TYPES.map((type) => (
            <WordOption key={type} value={type} word={FIELD_TYPE_NAMES[type]} />
          ))}
        </select>
        {repeats && (
          <p id={idBase + '-fs-field-type-note'} className="fs-prop-row__hint">
            <Say word={word('dataType.repeats')} />
          </p>
        )}
        {refusedNote && (
          <p id={idBase + '-fs-field-type-refused'} className="fs-prop-row__hint">
            <Say word={refusedNote} />
          </p>
        )}
      </div>

      <div className="fs-prop-row">
        <label htmlFor={idBase + '-fs-auto-validate'}>
          <Say word={word('rules.whileTyping')} />
        </label>
        <input
          id={idBase + '-fs-auto-validate'}
          type="checkbox"
          checked={schema.autoValidate === true}
          onChange={(e) => write({ autoValidate: e.target.checked })}
        />
      </div>

      <h3 className="fs-rules__heading">
        <Say word={word('rules.heading')} />{' '}
        <span className="fs-rules__count">{stored.length}</span>
      </h3>

      {stored.length === 0 ? (
        <p className="fs-empty">
          <Say word={word('rules.none')} />
        </p>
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
          <Say
            word={word('rules.mayBeEmpty', { rule: word('ruleName.required') })}
            wrap={{ rule: 'strong' }}
          />
        </p>
      )}

      <div className="fs-rules__add">
        <label className="fs-visually-hidden" htmlFor={idBase + '-fs-add-rule'}>
          <Say word={word('rules.add')} />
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
          <WordOption value="" word={word('rules.choose')} />
          {addable.filter(suits).map(ruleOption)}
          {unsuited.length > 0 && (
            <optgroup label={say(word('rules.otherTypes'))}>{unsuited.map(ruleOption)}</optgroup>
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
  const guarded =
    !!rule && typeof rule === 'object' && (rule as { when?: unknown }).when !== undefined
  const name = numberedWord(ruleName(rule), ordinal)
  const why = isNamed(rule)
    ? word(guarded ? 'rule.valueUnreadableGuarded' : 'rule.valueUnreadable')
    : guarded
      ? word(rawEditing ? 'rule.unreadableGuardedCorrectable' : 'rule.unreadableGuarded')
      : word(rawEditing ? 'rule.unreadableCorrectable' : 'rule.unreadable')

  return (
    <li className="fs-rule">
      <div role="group" aria-labelledby={nameId}>
        <div className="fs-rule__head">
          <span id={nameId} className="fs-rule__name">
            <Say word={name} wrap={{ rule: 'code' }} />
          </span>
          <RemoveButton
            className="fs-rule__remove"
            label={word('rule.remove', { rule: name })}
            onClick={onRemove}
          />
        </div>
        <p className="fs-rule__note">
          <Say word={why} />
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
  const { attrs } = useWording()
  const id = idBase + '-fs-rule-' + String(index)
  const label = numberedWord(ruleName(rule), ordinal)
  const problem = rule.key === 'pattern' ? whyPatternRefused(rule.value) : undefined
  const unread = rule.key === 'pattern' && !problem && schemaPattern(rule.value) === undefined

  return (
    <li className="fs-rule">
      <div role="group" aria-labelledby={id + '-name'}>
        <div className="fs-rule__head">
          <span id={id + '-name'} className="fs-rule__name">
            <Say word={label} />
          </span>
          <RemoveButton
            className="fs-rule__remove"
            label={word('rule.remove', { rule: label })}
            onClick={onRemove}
          />
        </div>

        {isNumeric(rule) && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-value'}>
              <Say word={word('rule.value')} />
            </label>
            <NumberField
              id={id + '-value'}
              value={rule.value}
              onCommit={(next) => onChange({ ...rule, value: next })}
            />
          </div>
        )}

        {rule.key === 'pattern' && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-value'}>
              <Say word={word('rule.pattern')} />
            </label>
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
                <Say word={wordOf(problem)} />
              </p>
            ) : unread ? (
              <p id={id + '-value-export'} className="fs-prop-row__hint">
                <Say word={word('rule.patternNotExported', { portable: '\\p{L}' })} />
              </p>
            ) : null}
          </div>
        )}

        {rule.key === 'custom' && (
          <div className="fs-prop-row">
            <label htmlFor={id + '-expression'}>
              <Say word={word('rule.expression')} />
            </label>
            <textarea
              id={id + '-expression'}
              aria-describedby={
                evaluatorNoteId(id + '-expression') + (readOnly ? ' ' + id + '-read-only' : '')
              }
              readOnly={readOnly}
              rows={2}
              {...(rule.expression ? {} : attrs({ placeholder: word('rule.expressionHint') }))}
              value={rule.expression}
              onChange={(e) => onChange({ ...rule, expression: e.target.value })}
            />
            <EvaluatorNote fieldId={id + '-expression'} note={word('evaluator.rule')} />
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
          label={word('applyWhen.label')}
          subject={label}
          unrecognised={word('applyWhen.unrecognised')}
          expressionName={word('applyWhen.expression')}
          evaluatorNote={word('evaluator.applyWhen')}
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
    <WordOption
      key={encodeRef(of, key)}
      value={encodeRef(of, key)}
      word={word(of === 'row' ? 'rule.fieldInRow' : 'rule.fieldInForm', {
        field: answerName(of, key),
      })}
    />
  )

  return (
    <div className="fs-prop-row">
      <label htmlFor={id}>
        <Say word={word('rule.compareWith')} />
      </label>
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
        <WordOption value="form:" word={word('rule.chooseField')} />
        {field && !listed.includes(field) && option(scope, field)}
        {comparable.form.map((key) => option('form', key))}
        {comparable.row?.map((key) => option('row', key))}
      </select>
    </div>
  )
}

const MESSAGE: PropSchema = {
  name: 'message',
  label: 'message',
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
      label={word('rule.message')}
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
