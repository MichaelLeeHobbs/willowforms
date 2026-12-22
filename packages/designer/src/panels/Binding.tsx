import { useContext } from 'react'
import type { ReactNode } from 'react'
import { languageTag } from '@willowforms/core'
import type { Language, PropSchema, PropValue } from '@willowforms/core'

import { unreadableTag } from '@willowforms/core/internal'

import { spokenNames } from '../language.js'
import type { RenameResult } from '../store.js'
import { useNewCondition } from './ConditionEditor.js'
import { DraftInput } from './DraftInput.js'
import { EvaluatorNote, evaluatorNoteId } from './EvaluatorNote.js'
import { RawEditing, ReadOnlyNote } from './rawEditing.js'
import { bundleFor, textFor } from './translations.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

export type BindingKind = PropValue['kind']

/**
 * A seed only: a component rename never rewrites the key or its bundles. See
 * docs/spec/07-bindings.md.
 */
export function translationKey(componentKey: string, propName: string): string {
  return componentKey + '_' + propName
}

export function kindsFor(schema: PropSchema, rawEditing = true): BindingKind[] {
  const kinds: BindingKind[] = ['static']
  if (rawEditing && schema.computable !== false) kinds.push('computed')
  if (schema.localizable) kinds.push('i18n')
  if (schema.conditional) kinds.push('condition')
  return kinds
}

const KIND_LABELS: Record<BindingKind, Word> = {
  static: word('binding.value'),
  computed: word('binding.expression'),
  i18n: word('binding.translation'),
  condition: word('binding.condition'),
}

export interface BindingKindPickerProps {
  id: string
  schema: PropSchema
  /** What the property is called. */
  name: string | Word
  value: PropValue | undefined
  /** The key a switch to a translation starts with: `freshKey` over `translationKey`. */
  translationSeed: string
  firstDataKey?: string
  /** `row` inside a repeater: a form-scope seed there is false on arrival. */
  firstDataKeyScope?: 'form' | 'row'
  /** Names the stored kind without letting the author replace it. */
  disabled?: boolean
  onChange: (value: PropValue | undefined) => void
}

export function BindingKindPicker({
  id,
  schema,
  name,
  value,
  translationSeed,
  firstDataKey,
  firstDataKeyScope,
  disabled,
  onChange,
}: BindingKindPickerProps): ReactNode {
  const newCondition = useNewCondition()
  const offered = kindsFor(schema, useContext(RawEditing))
  const current: BindingKind = value?.kind ?? 'static'
  // A stored kind the kit does not offer is still named: the select would show its first one.
  const kinds = offered.includes(current) ? offered : [...offered, current]
  if (kinds.length < 2) return null

  return (
    <div className="fs-binding__kind">
      <label className="fs-visually-hidden" htmlFor={id}>
        <Say word={word('binding.choose', { property: name })} />
      </label>
      <select
        id={id}
        className="fs-binding__mode"
        disabled={disabled}
        value={current}
        onChange={(e) => {
          const kind = e.target.value as BindingKind
          if (kind === current) return

          /*
           * Each kind starts empty: a value from one kind means nothing in another. Text turned
           * into a translation is the exception, and `PropRow` carries it
           * (docs/spec/07-bindings.md).
           */
          switch (kind) {
            case 'static':
              onChange(undefined)
              return
            case 'computed':
              onChange({ kind: 'computed', expression: '' })
              return
            case 'i18n':
              onChange({ kind: 'i18n', key: translationSeed })
              return
            case 'condition':
              if (firstDataKey) {
                onChange({
                  kind: 'condition',
                  condition: newCondition(firstDataKey, firstDataKeyScope),
                })
              }
              return
            default:
              return unreadableTag(kind, undefined)
          }
        }}
      >
        {kinds.map((kind) => (
          <WordOption
            key={kind}
            value={kind}
            disabled={kind === 'condition' && kind !== current && !firstDataKey}
            word={KIND_LABELS[kind] ?? word('binding.other', { kind: String(kind) })}
          />
        ))}
      </select>
    </div>
  )
}

export interface ComputedEditorProps {
  id: string
  /** The box's name. */
  name: Word
  value: Extract<PropValue, { kind: 'computed' }>
  evaluatorNote: Word
  onChange: (value: PropValue) => void
}

export function ComputedEditor({
  id,
  value,
  name,
  evaluatorNote,
  onChange,
}: ComputedEditorProps): ReactNode {
  const { attrs } = useWording()
  const readOnly = !useContext(RawEditing)
  return (
    <>
      <textarea
        id={id}
        className="fs-binding__expression"
        {...attrs({ 'aria-label': name })}
        aria-describedby={evaluatorNoteId(id) + (readOnly ? ' ' + id + '-read-only' : '')}
        readOnly={readOnly}
        rows={2}
        spellCheck={false}
        // eslint-disable-next-line words/no-restricted-syntax -- an example of code, the same in every language.
        placeholder="data.firstName + ' ' + data.lastName"
        value={value.expression}
        onChange={(e) => onChange({ kind: 'computed', expression: e.target.value })}
      />
      <EvaluatorNote fieldId={id} note={evaluatorNote} />
      {readOnly && <ReadOnlyNote id={id + '-read-only'} what="expressions" />}
    </>
  )
}

export interface TranslationEditorProps {
  id: string
  value: Extract<PropValue, { kind: 'i18n' }>
  languages: Language[]
  defaultLanguage: string
  translations: Record<string, Record<string, string>>
  onChange: (value: PropValue) => void
  onTranslate: (language: string, key: string, text: string) => void
  /** `DesignerApi['batch']`, so a key change is one undo step. */
  batch: (run: () => void) => void
  /** The id of a warning that the default language's text is missing. */
  missingId?: string | undefined
  /** Text to offer the default language while it has none. */
  offer: string
}

function TranslationKeyField({
  id,
  value,
  languages,
  translations,
  onRename,
}: {
  id: string
  value: string
  languages: Language[]
  translations: Record<string, Record<string, string>>
  onRename: (next: string, carried: [string, string][]) => void
}): ReactNode {
  const { attrs } = useWording()
  const commit = (trimmed: string): RenameResult => {
    if (!trimmed) return { ok: false, reason: '' }

    const carried = languages
      .map((language): [string, string] => {
        const tag = languageTag(language)
        return [tag, textFor(bundleFor(translations, tag), value)]
      })
      .filter(([tag, text]) => text !== '' && textFor(bundleFor(translations, tag), trimmed) === '')

    onRename(trimmed, carried)
    return { ok: true }
  }

  return (
    <DraftInput
      id={id}
      className="fs-binding__key"
      {...attrs({ 'aria-label': word('translation.key') })}
      value={value}
      normalize={(draft) => draft.trim()}
      onCommit={commit}
    />
  )
}

export function TranslationEditor({
  id,
  value,
  languages,
  defaultLanguage,
  translations,
  onChange,
  onTranslate,
  batch,
  missingId,
  offer,
}: TranslationEditorProps): ReactNode {
  const names = spokenNames(languages)
  return (
    <>
      {}
      <TranslationKeyField
        id={id}
        value={value.key}
        languages={languages}
        translations={translations}
        onRename={(next, carried) =>
          batch(() => {
            onChange({ kind: 'i18n', key: next })

            // A copy, not a move: another property may still use the old key.
            for (const [language, text] of carried) onTranslate(language, next, text)
          })
        }
      />

      <ul className="fs-binding__languages">
        {languages.map((language, at) => {
          const tag = languageTag(language)
          const text = textFor(bundleFor(translations, tag), value.key)
          const fieldId = id + '-' + String(at) + '-' + tag
          return (
            /*
             * Position and tag: two `languages` entries can share a tag, and the React key and the
             * input id must stay unique.
             */
            <li key={String(at) + ':' + tag}>
              <div className="fs-binding__language-head">
                {/* The tag for a nameless language, so every control has a label (docs/accessibility.md). */}
                <label htmlFor={fieldId}>{names[at]}</label>
                {tag === defaultLanguage && (
                  <span className="fs-binding__default">
                    <Say word={word('translation.default')} />
                  </span>
                )}
              </div>
              <input
                id={fieldId}
                type="text"
                dir={language.bidi}
                lang={tag}
                value={text}
                {...(missingId && tag === defaultLanguage
                  ? { 'aria-invalid': true, 'aria-describedby': missingId }
                  : {})}
                onChange={(e) => onTranslate(tag, value.key, e.target.value)}
              />
              {offer !== '' && text === '' && tag === defaultLanguage && (
                <button
                  type="button"
                  onClick={() => {
                    onTranslate(tag, value.key, offer)
                    // The button goes once it is used, and focus would go with it.
                    document.getElementById(fieldId)?.focus()
                  }}
                >
                  <Say word={word('translation.use', { text: offer })} />
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <p className="fs-prop-row__hint">
        <Say word={word('translation.hint')} />
      </p>
    </>
  )
}
