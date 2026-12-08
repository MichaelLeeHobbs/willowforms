import type { ReactNode } from 'react'
import { languageTag } from '@willowforms/core'
import type { JsonValue, Language } from '@willowforms/core'

import { nameOf } from '../language.js'
import { bundleFor, textFor } from './translations.js'

type Entry = { [key: string]: JsonValue }

function isEntry(value: JsonValue | undefined): value is Entry {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function keyOf(entry: JsonValue | undefined): string | undefined {
  if (!isEntry(entry) || !Object.hasOwn(entry, 'labelKey')) return undefined
  const key = entry['labelKey']
  return typeof key === 'string' && key !== '' ? key : undefined
}

/** True for a list whose entries carry a label a respondent reads: choices, breadcrumb items. */
export function hasLabels(value: JsonValue | undefined): value is JsonValue[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((entry) => isEntry(entry) && typeof entry['label'] === 'string')
  )
}

/**
 * Seeded from the component and property, then numbered past every key the list
 * already holds, so reordering or removing an entry never hands its key to another.
 */
function freshKey(seed: string, entries: readonly JsonValue[]): string {
  const taken = new Set(entries.map(keyOf))
  let at = 1
  while (taken.has(seed + '_' + String(at))) at += 1
  return seed + '_' + String(at)
}

export function ListLabelTranslations({
  id,
  name,
  seed,
  entries,
  languages,
  defaultLanguage,
  translations,
  onChange,
  onTranslate,
}: {
  id: string
  /** The property's label, so two lists on one component name their controls apart. */
  name: string
  seed: string
  entries: JsonValue[]
  languages: Language[]
  defaultLanguage: string
  translations: Record<string, Record<string, string>>
  onChange: (entries: JsonValue[]) => void
  onTranslate: (language: string, key: string, text: string) => void
}): ReactNode {
  const on = entries.some((entry) => keyOf(entry) !== undefined)

  const withKeys = (): JsonValue[] => {
    const next = [...entries]
    next.forEach((entry, at) => {
      if (isEntry(entry) && keyOf(entry) === undefined) {
        next[at] = { ...entry, labelKey: freshKey(seed, next) }
      }
    })
    return next
  }

  const withoutKeys = (): JsonValue[] =>
    entries.map((entry) => {
      if (!isEntry(entry) || !Object.hasOwn(entry, 'labelKey')) return entry
      const { labelKey: _dropped, ...rest } = entry
      return rest
    })

  return (
    <div className="fs-options-editor">
      <label htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={on}
          onChange={(event) => onChange(event.target.checked ? withKeys() : withoutKeys())}
        />{' '}
        Translate the {name.toLowerCase()} labels
      </label>
      {on &&
        entries.map((entry, at) => {
          if (!isEntry(entry)) return null
          const label = typeof entry['label'] === 'string' ? entry['label'] : ''
          return (
            <fieldset key={at} className="fs-options-editor__row">
              <legend>{label || 'Item ' + String(at + 1)}</legend>
              <ul className="fs-binding__languages">
                {languages.map((language, index) => {
                  const tag = languageTag(language)
                  const key = keyOf(entry)
                  const fieldId = id + '-' + String(at) + '-' + String(index) + '-' + tag
                  return (
                    <li key={String(index) + ':' + tag}>
                      <div className="fs-binding__language-head">
                        <label htmlFor={fieldId}>{nameOf(language) || tag}</label>
                        {tag === defaultLanguage && (
                          <span className="fs-binding__default">default</span>
                        )}
                      </div>
                      <input
                        id={fieldId}
                        type="text"
                        dir={language.bidi}
                        placeholder={label}
                        value={key ? textFor(bundleFor(translations, tag), key) : ''}
                        onChange={(event) => {
                          // An entry added after translating was switched on has no key yet.
                          const target = key ?? freshKey(seed, entries)
                          if (!key) {
                            onChange(
                              entries.map((each, place) =>
                                place === at ? { ...entry, labelKey: target } : each,
                              ),
                            )
                          }
                          onTranslate(tag, target, event.target.value)
                        }}
                      />
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          )
        })}
      {on && (
        <p className="fs-prop-row__hint">
          A language with no text for an entry shows its label. Turning this off keeps the
          translations in the document.
        </p>
      )}
    </div>
  )
}
