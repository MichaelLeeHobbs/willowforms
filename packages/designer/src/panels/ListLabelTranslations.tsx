import type { ReactNode } from 'react'
import { isRecord, languageTag } from '@willowforms/core'
import type { JsonValue, Language } from '@willowforms/core'

import { spokenNames } from '../language.js'
import { bundleFor, textFor } from './translations.js'
import { Say } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

function keyOf(entry: JsonValue | undefined): string | undefined {
  if (!isRecord(entry) || !Object.hasOwn(entry, 'labelKey')) return undefined
  const key = entry['labelKey']
  return typeof key === 'string' && key !== '' ? key : undefined
}

function ownKeys(entries: readonly JsonValue[]): (string | undefined)[] {
  const seen = new Set<string>()
  return entries.map((entry) => {
    const key = keyOf(entry)
    if (key === undefined || seen.has(key)) return undefined
    seen.add(key)
    return key
  })
}

/** Also true once keys exist, so translating can still be switched off whatever the labels became. */
export function hasLabels(value: JsonValue | undefined): value is JsonValue[] {
  return (
    Array.isArray(value) &&
    value.some(
      (entry) =>
        isRecord(entry) && (typeof entry['label'] === 'string' || keyOf(entry) !== undefined),
    )
  )
}

/** `inUse` is `keysInUse` of the document; `entries` may be a kit default the document does not hold. */
function keyMaker(
  seed: string,
  entries: readonly JsonValue[],
  inUse: ReadonlySet<string>,
): () => string {
  const taken = new Set<string>(inUse)
  for (const key of ownKeys(entries)) if (key !== undefined) taken.add(key)
  let at = 0
  for (const key of taken) {
    // Nine digits, so counting on from one stays exact.
    const match = key.startsWith(seed + '_') ? /^\d{1,9}$/.exec(key.slice(seed.length + 1)) : null
    if (match) at = Math.max(at, Number(match[0]))
  }
  return () => {
    let key: string
    do {
      at += 1
      key = seed + '_' + String(at)
    } while (taken.has(key))
    taken.add(key)
    return key
  }
}

export function ListLabelTranslations({
  id,
  name,
  seed,
  entries,
  languages,
  defaultLanguage,
  translations,
  taken,
  onChange,
  onTranslate,
}: {
  id: string
  /** What the property is called, so two lists on one component name their controls apart. */
  name: string | Word
  seed: string
  entries: JsonValue[]
  languages: Language[]
  defaultLanguage: string
  translations: Record<string, Record<string, string>>
  taken: ReadonlySet<string>
  onChange: (entries: JsonValue[]) => void
  onTranslate: (language: string, key: string, text: string) => void
}): ReactNode {
  const keys = ownKeys(entries)
  const on = keys.some((key) => key !== undefined)
  // The default language reads `label` itself: a second field for it would be a second source.
  const others = languages.filter((language) => languageTag(language) !== defaultLanguage)
  const names = spokenNames(others)
  const hintId = id + '-hint'

  const keyed = (): JsonValue[] => {
    const next = keyMaker(seed, entries, taken)
    return entries.map((entry, at) =>
      isRecord(entry) && keys[at] === undefined ? { ...entry, labelKey: next() } : entry,
    )
  }

  const unkeyed = (): JsonValue[] =>
    entries.map((entry) => {
      if (!isRecord(entry) || !Object.hasOwn(entry, 'labelKey')) return entry
      const { labelKey: _dropped, ...rest } = entry
      return rest
    })

  return (
    <div className="fs-options-editor">
      <label htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          aria-describedby={hintId}
          checked={on}
          onChange={(event) => onChange(event.target.checked ? keyed() : unkeyed())}
        />{' '}
        <Say word={word('choice.translate', { property: name })} />
      </label>
      <p id={hintId} className="fs-prop-row__hint">
        <Say word={word('choice.translateHint')} />
      </p>
      {on &&
        entries.map((entry, at) => {
          if (!isRecord(entry)) return null
          const label = typeof entry['label'] === 'string' ? entry['label'] : ''
          const key = keys[at]
          return (
            <fieldset key={at} className="fs-options-editor__row">
              <legend lang={defaultLanguage}>{String(at + 1) + '. ' + label}</legend>
              <ul className="fs-binding__languages">
                {others.map((language, index) => {
                  const tag = languageTag(language)
                  const fieldId = id + '-' + String(at) + '-' + String(index) + '-' + tag
                  const text = key ? textFor(bundleFor(translations, tag), key) : ''
                  return (
                    <li key={String(index) + ':' + tag}>
                      <label htmlFor={fieldId}>{names[index]}</label>
                      <input
                        id={fieldId}
                        type="text"
                        dir={language.bidi}
                        // Empty, it shows the label, which is in the default language.
                        lang={text ? tag : defaultLanguage}
                        placeholder={label}
                        value={text}
                        onChange={(event) => {
                          const target = key ?? keyMaker(seed, entries, taken)()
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
    </div>
  )
}
