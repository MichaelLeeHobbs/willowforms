import { useContext, useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  ComponentNode,
  FormDocument,
  IconName,
  JsonValue,
  Kit,
  Language,
  PropSchema,
  PropValue,
} from '@willowforms/core'
import type { KeyScopes } from '@willowforms/core/internal'
import {
  dataKeyOf,
  indexKit,
  isRecord,
  jsonToString,
  languagesOf,
  optionValue,
} from '@willowforms/core'
import { keyScopesFor, whyDataKeyNotSet, whyKeyNotRenamed } from '@willowforms/core/internal'

import { DraftInput } from './DraftInput.js'
import type { DraftResult } from './DraftInput.js'
import { ColorInput } from './FriendlyStyle.js'
import { GuardRow } from './GuardRow.js'
import { ImageSource } from './ImageSource.js'
import { OptionsEditor } from './OptionsEditor.js'
import { focusAfter } from '../focus.js'
import { Icon, ICON_NAMES } from '../Icon.js'
import {
  BindingKindPicker,
  ComputedEditor,
  TranslationEditor,
  kindsFor,
  translationKey,
} from './Binding.js'
import { ListLabelTranslations, hasLabels } from './ListLabelTranslations.js'
import { ConditionEditor } from './ConditionEditor.js'
import { InLanguage } from './InLanguage.js'
import { heldAsJson, RawEditing, ReadOnlyNote } from './rawEditing.js'
import { bundleFor, freshKey, keysInUse, textFor } from './translations.js'
import type { DesignerApi } from '../store.js'
import { markNames } from '../language.js'
import type { MarkName } from '../language.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { isEnglish, word, wordOf } from '../words/words.js'
import type { Message, Word } from '../words/words.js'

export interface PropertiesProps {
  api: DesignerApi
  kit: Kit
}

export function Properties({ api, kit }: PropertiesProps): ReactNode {
  const { language: interfaceLanguage } = useWording()
  const node = api.selectedNode

  if (!node) {
    return (
      <section className="fs-properties">
        <p className="fs-empty">
          <Say word={word('properties.noSelection')} />
        </p>
      </section>
    )
  }

  const def = indexKit(kit).get(node.type)
  const markName = markNames(kit, interfaceLanguage)
  const props = def?.props ?? []
  const main = props.filter((prop) => (prop.section ?? 'main') === 'main')
  const advanced = props.filter((prop) => prop.section === 'advanced')

  const scopes = keyScopesFor(api.document.root, node.key)

  return (
    <section className="fs-properties">
      <h2 className="fs-panel__heading" lang={def && markName(def, def.label)}>
        {def?.label ?? node.type}
      </h2>

      <KeyField
        value={node.key}
        onRename={(next) => {
          const problem = whyKeyNotRenamed(api.document.root, node.key, next)
          return problem ? { ok: false, reason: wordOf(problem) } : api.renameKey(node.key, next)
        }}
      />

      {node.schema && (
        <DataKeyField
          key={node.key + ':dataKey'}
          nodeKey={node.key}
          value={node.dataKey ?? node.key}
          overridden={node.dataKey !== undefined}
          onCommit={(next) => {
            const problem = whyDataKeyNotSet(api.document.root, node.key, next || node.key)
            return problem ? { ok: false, reason: wordOf(problem) } : api.setDataKey(node.key, next)
          }}
        />
      )}

      <GuardRow
        key={node.key + ':renderWhen'}
        label={word('showWhen.label')}
        subject={word('showWhen.label')}
        unrecognised={word('showWhen.unrecognised')}
        expressionName={word('expression.name', { subject: word('showWhen.label') })}
        evaluatorNote={word('evaluator.showWhen')}
        value={node.renderWhen}
        dataKeys={withoutOwn(scopes.form, node)}
        {...(scopes.row ? { rowDataKeys: withoutOwn(scopes.row, node) } : {})}
        onChange={(next) => api.setRenderWhen(node.key, next)}
      />

      {!def && (
        <p className="fs-empty">
          <Say word={word('properties.notInKit', { type: node.type })} />
        </p>
      )}

      <PropRows
        api={api}
        node={node}
        schemas={main}
        scopes={scopes}
        defaults={def?.defaultProps}
        markName={markName}
      />

      {advanced.length > 0 && (
        <details className="fs-advanced">
          <summary>
            <Say word={word('properties.advanced')} />
          </summary>
          <PropRows
            api={api}
            node={node}
            schemas={advanced}
            scopes={scopes}
            defaults={def?.defaultProps}
            markName={markName}
          />
        </details>
      )}
    </section>
  )
}

/**
 * Unlike the key, a data key may repeat: two fields behind opposite
 * `renderWhen` guards can write one value.
 */
function DataKeyField({
  nodeKey,
  value,
  overridden,
  onCommit,
}: {
  nodeKey: string
  value: string
  overridden: boolean
  onCommit: (next: string) => DraftResult
}): ReactNode {
  const idBase = useId()

  return (
    <div className="fs-prop-row">
      <label htmlFor={idBase + '-fs-prop-datakey'}>
        <Say word={word('dataKey.label')} />
      </label>
      <DraftInput
        id={idBase + '-fs-prop-datakey'}
        value={value}
        placeholder={nodeKey}
        hintId={idBase + '-fs-prop-datakey-hint'}
        normalize={trim}
        onCommit={onCommit}
      />
      <p id={idBase + '-fs-prop-datakey-hint'} className="fs-prop-row__hint">
        <Say
          word={
            overridden
              ? word('dataKey.submittedAs', { dataKey: value, component: nodeKey })
              : word('dataKey.hint')
          }
        />
      </p>
    </div>
  )
}

/**
 * Committed on blur or Enter, not per keystroke: each rename is an undo entry,
 * and the store refuses the empty key a cleared field passes through.
 */
function KeyField({
  value,
  onRename,
}: {
  value: string
  onRename: (next: string) => DraftResult
}): ReactNode {
  const idBase = useId()

  return (
    <div className="fs-prop-row">
      <label htmlFor={idBase + '-fs-prop-key'}>
        <Say word={word('componentKey.label')} />
      </label>
      <DraftInput id={idBase + '-fs-prop-key'} value={value} normalize={trim} onCommit={onRename} />
    </div>
  )
}

const trim = (text: string): string => text.trim()

export function PropRows({
  api,
  node,
  schemas,
  scopes,
  defaults,
  markName,
}: {
  api: DesignerApi
  node: ComponentNode
  schemas: PropSchema[]
  scopes: KeyScopes
  defaults?: Record<string, JsonValue> | undefined
  markName: MarkName
}): ReactNode {
  // Not `withoutOwn`: disabling a component on its own value is a real need.
  const dataKeys = scopes.form
  const taken = useMemo(() => keysInUse(api.document), [api.document])

  return (
    <>
      {schemas.map((schema) => (
        <PropRow
          // Keyed by component too, or an uncontrolled editor carries one
          // component's value onto another of the same type.
          key={node.key + ':' + schema.name}
          schema={schema}
          markName={markName}
          node={node}
          value={node.props[schema.name]}
          defaultValue={defaults?.[schema.name]}
          componentKey={node.key}
          taken={taken}
          dataKeys={dataKeys}
          {...(scopes.row ? { rowDataKeys: scopes.row } : {})}

          languages={languagesOf(api.document)}
          defaultLanguage={api.document.defaultLanguage}
          translations={api.document.translations}
          onChange={(next) =>
            (schema.editor === 'options' ? api.setOptions : api.setProp)(
              node.key,
              schema.name,
              next,
            )
          }
          onTranslate={api.setTranslation}
          batch={api.batch}
          missing={missingText(schema, schemas, node.props, defaults, api.document)}
        />
      ))}
    </>
  )
}

/** A computed or conditional value is not flagged: what it resolves to is unknown until the form runs. */
function missingText(
  schema: PropSchema,
  schemas: PropSchema[],
  props: Record<string, PropValue>,
  defaults: Record<string, JsonValue> | undefined,
  document: Pick<FormDocument, 'translations' | 'defaultLanguage'>,
): Word | undefined {
  const waiver = schema.requiredUnless
  if (waiver === undefined) return undefined
  const own = props[schema.name]
  let current: JsonValue | undefined
  if (own === undefined) current = defaults?.[schema.name]
  else if (own.kind === 'static') current = own.value
  else if (own.kind === 'i18n')
    current = textFor(bundleFor(document.translations, document.defaultLanguage), own.key)
  else return undefined
  if (typeof current === 'string' ? current.trim() !== '' : current != null) return undefined
  const off = props[waiver]
  if (off === undefined ? defaults?.[waiver] === true : off.kind !== 'static' || off.value === true)
    return undefined
  const alternative = schemas.find((other) => other.name === waiver)?.label ?? waiver
  return word('property.missing', { property: schema.label, alternative })
}

/**
 * A component cannot test its own field: hiding it on its own emptiness removes
 * the control that fills it. Only filtered when the node has a field, because
 * `dataKeyOf` falls back to the node key, which a container may share.
 */
export function withoutOwn(keys: string[], node: ComponentNode): string[] {
  return node.schema ? keys.filter((key) => key !== dataKeyOf(node)) : keys
}

/**
 * The row wins: a form-scope seed inside a row names a key the top level does
 * not hold, so the new condition is false at once.
 */
function seedProps(
  dataKeys: string[],
  rowDataKeys: string[] | undefined,
): { firstDataKey: string; firstDataKeyScope?: 'form' | 'row' } | undefined {
  const inRow = rowDataKeys?.[0]
  if (inRow !== undefined) return { firstDataKey: inRow, firstDataKeyScope: 'row' }
  const first = dataKeys[0]
  return first === undefined ? undefined : { firstDataKey: first }
}

interface PropRowProps {
  schema: PropSchema
  /** The designer's own name for the property, in place of the schema's label. */
  label?: Word | undefined
  /** The component whose property this is; the options editor reads its Radio items. */
  node?: ComponentNode | undefined
  value: PropValue | undefined
  defaultValue: JsonValue | undefined
  componentKey: string
  taken: ReadonlySet<string>
  /** Overrides the seed made from `componentKey` and the property name, as a rule message does. */
  translationSeed?: string | undefined
  /** Form-scope data keys. */
  dataKeys: string[]
  rowDataKeys?: string[] | undefined
  languages: Language[]
  defaultLanguage: string
  translations: Record<string, Record<string, string>>
  onChange: (value: PropValue | undefined) => void
  onTranslate: (language: string, key: string, text: string) => void
  batch: (run: () => void) => void
  missing?: Message | undefined
  /** In English, as core's default messages are. */
  placeholder?: string | undefined
  /** For the schema's own label, hint and options. Left out where the designer names the row. */
  markName?: MarkName | undefined
}

export function PropRow({
  schema,
  label: ownLabel,
  node,
  value,
  defaultValue,
  componentKey,
  taken,
  translationSeed,
  dataKeys,
  rowDataKeys,
  languages,
  defaultLanguage,
  translations,
  onChange,
  onTranslate,
  batch,
  missing,
  placeholder,
  markName,
}: PropRowProps): ReactNode {
  const { say, language: interfaceLanguage } = useWording()
  const label = ownLabel ?? schema.label
  const idBase = useId()
  const id = idBase + '-fs-prop-' + schema.name
  const hintId = schema.hint ? id + '-hint' : undefined
  const described = [missing && id + '-missing', hintId].filter(Boolean).join(' ') || undefined
  const flagged = {
    ...(missing ? { 'aria-invalid': true as const } : {}),
    'aria-describedby': described,
  }
  const isSet = value !== undefined
  // The value an unbound row shows, and none for a binding.
  const raw =
    value?.kind === 'static' ? value.value : value?.kind === undefined ? defaultValue : undefined
  // Only the author can say that the text is still what the translation should read (CONF-PROP-12).
  const [offer, setOffer] = useState({ key: '', text: '' })
  // A placeholder takes the box's language, and only an empty box shows it.
  const placeholderLanguage = isEnglish(interfaceLanguage) ? {} : { lang: 'en' }
  const ownWords =
    placeholder && !raw ? placeholderLanguage : schema.localizable ? { lang: defaultLanguage } : {}
  const set = (v: JsonValue): void => onChange({ kind: 'static', value: v })
  const json = schema.editor === 'json'
  const rawEditing = useContext(RawEditing)
  // A value the author cannot type again must not be lost to Reset or a change of mode.
  const holdsJson =
    json ||
    (schema.editor === 'options' &&
      Array.isArray(raw) &&
      raw.some((option) => isRecord(option) && heldAsJson(option['value'] ?? null)))
  const locked =
    !rawEditing && (value?.kind === 'computed' || (holdsJson && value?.kind === 'static'))
  const noEditor = json && !rawEditing && !isSet

  const kindPicker = (
    <BindingKindPicker
      id={id + '-mode'}
      schema={schema}
      name={label}
      value={value}
      translationSeed={
        translationSeed ?? freshKey(translationKey(componentKey, schema.name), taken)
      }
      {...(seedProps(dataKeys, rowDataKeys) ?? {})}
      disabled={locked}
      onChange={(next) => {
        if (next?.kind === 'i18n')
          setOffer({ key: next.key, text: typeof raw === 'string' ? raw : '' })
        onChange(next)
      }}
    />
  )
  const reset = locked ? null : (
    <ClearButton property={label} editorId={id} onClear={() => onChange(undefined)} />
  )

  const name = (
    <>
      {typeof label === 'string' ? (
        <InLanguage language={markName?.(schema, label)}>{label}</InLanguage>
      ) : (
        <Say word={label} />
      )}
      {isSet && (
        <>
          {/* ARIA prohibits aria-label on a span with no role, so the word is hidden text. */}
          <span className="fs-prop-row__dot" aria-hidden="true" />
          <span className="fs-visually-hidden">
            {' '}
            <Say word={word('property.modified')} />
          </span>
        </>
      )}
    </>
  )

  if (value?.kind === 'computed' || value?.kind === 'i18n' || value?.kind === 'condition') {
    return (
      <div className="fs-prop-row fs-prop-row--wide is-set is-binding">
        {value.kind === 'condition' ? (
          <span id={id + '-caption'} className="fs-prop-row__caption">
            {name}
          </span>
        ) : (
          <label id={id + '-caption'} htmlFor={id}>
            {name}
          </label>
        )}
        {reset}
        {/* The editors name their own controls, so the property's name is the group's. */}
        <div className="fs-prop-row__control" role="group" aria-labelledby={id + '-caption'}>
          {kindPicker}
          {value.kind === 'computed' ? (
            <ComputedEditor
              id={id}
              name={word('expression.name', { subject: label })}
              value={value}
              evaluatorNote={word('evaluator.property')}
              onChange={onChange}
            />
          ) : value.kind === 'i18n' ? (
            <TranslationEditor
              id={id}
              value={value}
              languages={languages}
              defaultLanguage={defaultLanguage}
              translations={translations}
              onChange={onChange}
              onTranslate={onTranslate}
              batch={batch}
              missingId={missing && id + '-missing'}
              offer={offer.key === value.key ? offer.text : ''}
            />
          ) : (
            <ConditionEditor
              id={id}
              subject={label}
              value={value.condition}
              dataKeys={dataKeys}
              rowDataKeys={rowDataKeys}
              onChange={(condition) => onChange({ kind: 'condition', condition })}
            />
          )}
        </div>
        {missing && (
          <p id={id + '-missing'} className="fs-prop-row__hint is-error">
            <Say word={missing} />
          </p>
        )}
      </div>
    )
  }

  const labels = (schema.editor === 'options' || json) && hasLabels(raw) ? raw : undefined
  if (noEditor && !labels && kindsFor(schema, false).length < 2) return null
  const wide = schema.editor === 'options' || schema.editor === 'image' || labels !== undefined

  return (
    <div className={'fs-prop-row' + (isSet ? ' is-set' : '') + (wide ? ' fs-prop-row--wide' : '')}>
      {schema.editor === 'options' || noEditor ? (
        <span id={id + '-caption'} className="fs-prop-row__caption">
          {name}
        </span>
      ) : (
        <label htmlFor={id}>{name}</label>
      )}
      {isSet && wide && reset}

      <div className="fs-prop-row__control">
        {kindPicker}

        {schema.editor === 'multiline' ? (
          <textarea
            id={id}
            rows={3}
            {...ownWords}
            {...flagged}
            value={typeof raw === 'string' ? raw : ''}
            onChange={(e) => set(e.target.value)}
          />
        ) : schema.editor === 'boolean' ? (
          <input
            id={id}
            type="checkbox"
            aria-describedby={described}
            checked={raw === true}
            onChange={(e) => set(e.target.checked)}
          />
        ) : schema.editor === 'number' ? (
          <input
            id={id}
            type="number"
            aria-describedby={described}
            value={typeof raw === 'number' ? raw : ''}
            onChange={(e) =>
              // `Number('1e999')` is Infinity and `Number('-')` is NaN, and neither is JSON.
              e.target.value === '' || !Number.isFinite(Number(e.target.value))
                ? onChange(undefined)
                : set(Number(e.target.value))
            }
          />
        ) : schema.editor === 'select' ? (
          <select
            id={id}
            aria-describedby={described}
            value={jsonToString(raw)}
            onChange={(e) =>
              e.target.value === ''
                ? onChange(undefined)
                : // The options, not their values: `optionValue` reads `value` off each.
                  set(optionValue(schema.options ?? [], e.target.value))
            }
          >
            <WordOption value="" word={word('property.default')} />
            {schema.options?.map((o) => (
              <option
                key={jsonToString(o.value)}
                value={jsonToString(o.value)}
                lang={markName?.(o, o.label)}
              >
                {o.label}
              </option>
            ))}
          </select>
        ) : schema.editor === 'image' ? (
          <ImageSource
            id={id}
            hintId={described}
            value={typeof raw === 'string' ? raw : ''}
            onChange={set}
          />
        ) : schema.editor === 'options' ? (
          <OptionsEditor
            id={id}
            labelledBy={id + '-caption'}
            hintId={described}
            value={raw}
            {...(node ? { node } : {})}
            language={defaultLanguage}
            onChange={set}
          />
        ) : noEditor ? null : json ? (
          <JsonEditor
            id={id}
            hintId={described}
            value={raw}
            onChange={set}
            onClear={() => value !== undefined && onChange(undefined)}
          />
        ) : schema.editor === 'color' ? (
          <ColorInput
            id={id}
            hintId={described}
            label={say(label)}
            value={typeof raw === 'string' ? raw : ''}
            onChange={(next) => {
              set(next)
              return { ok: true }
            }}
          />
        ) : schema.editor === 'icon' ? (
          <IconEditor
            id={id}
            hintId={described}
            value={typeof raw === 'string' ? raw : ''}
            onChange={set}
          />
        ) : schema.editor === 'code' ? (
          <CodeEditor
            id={id}
            hintId={described}
            value={typeof raw === 'string' ? raw : ''}
            onChange={set}
          />
        ) : (
          <input
            id={id}
            type="text"
            {...ownWords}
            value={typeof raw === 'string' ? raw : ''}
            placeholder={placeholder}
            {...flagged}
            onChange={(e) => set(e.target.value)}
          />
        )}
        {labels && (
          <ListLabelTranslations
            id={id + '-labels'}
            name={label}
            seed={translationKey(componentKey, schema.name)}
            entries={labels}
            languages={languages}
            defaultLanguage={defaultLanguage}
            translations={translations}
            taken={taken}
            onChange={set}
            onTranslate={onTranslate}
          />
        )}
      </div>

      {isSet && !wide && reset}
      {missing && (
        <p id={id + '-missing'} className="fs-prop-row__hint is-error">
          <Say word={missing} />
        </p>
      )}
      {schema.hint && (
        <p id={hintId} className="fs-prop-row__hint" lang={markName?.(schema, schema.hint)}>
          {schema.hint}
        </p>
      )}
    </div>
  )
}

function ClearButton({
  property,
  editorId,
  onClear,
}: {
  property: string | Word
  editorId: string
  onClear: () => void
}): ReactNode {
  const { say } = useWording()
  return (
    <button
      type="button"
      className="fs-prop-row__clear"
      aria-label={say(word('property.resetNamed', { property }))}
      onClick={(event) => {
        const row = event.currentTarget.closest('.fs-prop-row')
        // The row can go too, when this kit has no editor for the property.
        const group = row?.parentElement
        focusAfter(onClear, () => [row?.querySelector('[id="' + editorId + '"]'), row, group])
      }}
    >
      <Say word={word('property.reset')} />
    </button>
  )
}

function jsonText(value: JsonValue): string {
  return JSON.stringify(value, null, 2)
}

function respelled(text: string): string {
  try {
    return jsonText(JSON.parse(text) as JsonValue)
  } catch {
    return text.trim() === '' ? '' : text
  }
}

function JsonEditor({
  id,
  hintId,
  value,
  onChange,
  onClear,
}: {
  id: string
  hintId: string | undefined
  value: JsonValue | undefined
  onChange: (value: JsonValue) => void
  onClear: () => void
}): ReactNode {
  const stored = value === undefined ? '' : jsonText(value)
  const readOnly = !useContext(RawEditing)
  const noteId = id + '-read-only'
  return (
    <>
      <DraftInput
        id={id}
        hintId={readOnly ? noteId + (hintId ? ' ' + hintId : '') : hintId}
        readOnly={readOnly}
        rows={4}
        spellCheck={false}
        keepRefused
        value={stored}
        normalize={(draft) => (respelled(draft) === stored ? stored : draft.trim())}
        onCommit={(text) => {
          if (text === '') {
            onClear()
            return { ok: true }
          }
          let next: JsonValue
          try {
            next = JSON.parse(text) as JsonValue
          } catch {
            return { ok: false, reason: word('json.invalid') }
          }
          onChange(next)
          return { ok: true }
        }}
      />
      {readOnly && <ReadOnlyNote id={noteId} what="JSON" />}
    </>
  )
}

function IconEditor({
  id,
  hintId,
  value,
  onChange,
}: {
  id: string
  hintId: string | undefined
  value: string
  onChange: (next: string) => void
}): ReactNode {
  const known = (ICON_NAMES as string[]).includes(value)
  return (
    <div className="fs-icon-picker">
      <span className="fs-icon-picker__preview" aria-hidden="true">
        {known ? <Icon name={value as IconName} /> : null}
      </span>
      <select
        id={id}
        aria-describedby={hintId}
        value={known ? value : ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <WordOption value="" word={word('icon.none')} />
        {ICON_NAMES.map((name) => (
          <WordOption key={name} value={name} word={word(`icon.${name}`)} />
        ))}
      </select>
    </div>
  )
}

function CodeEditor({
  id,
  hintId,
  value,
  onChange,
}: {
  id: string
  hintId: string | undefined
  value: string
  onChange: (next: string) => void
}): ReactNode {
  const lines = value === '' ? 0 : value.split('\n').length
  return (
    <div className="fs-code">
      <textarea
        id={id}
        className="fs-code__area"
        rows={5}
        aria-describedby={hintId}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="fs-code__count">
        <Say word={word('code.lines', { count: lines })} />
      </p>
    </div>
  )
}
