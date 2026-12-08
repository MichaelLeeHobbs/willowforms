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

/**
 * The key each entry translates under, or none. A key an earlier entry already holds
 * counts as none: copying a breadcrumb in the JSON editor copies its key, and two
 * entries sharing one would change together.
 */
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
        isEntry(entry) && (typeof entry['label'] === 'string' || keyOf(entry) !== undefined),
    )
  )
}

/**
 * Past the highest number this list has used and past every key any bundle holds: a
 * key whose entry was removed, or that was switched off, still has text, and handing
 * it to another entry would show that text on the wrong choice.
 */
function keyMaker(
  seed: string,
  entries: readonly JsonValue[],
  translations: Record<string, Record<string, string>>,
): () => string {
  const taken = new Set<string>(ownKeys(entries).filter((key) => key !== undefined))
  for (const bundle of Object.values(translations ?? {})) {
    if (bundle && typeof bundle === 'object') for (const key of Object.keys(bundle)) taken.add(key)
  }
  let at = 0
  for (const key of taken) {
    const match = key.startsWith(seed + '_') ? /^\d+$/.exec(key.slice(seed.length + 1)) : null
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
  const keys = ownKeys(entries)
  const on = keys.some((key) => key !== undefined)
  // The default language reads `label` itself: a second field for it would be a second source.
  const others = languages.filter((language) => languageTag(language) !== defaultLanguage)
  const hintId = id + '-hint'

  const keyed = (): JsonValue[] => {
    const next = keyMaker(seed, entries, translations)
    return entries.map((entry, at) =>
      isEntry(entry) && keys[at] === undefined ? { ...entry, labelKey: next() } : entry,
    )
  }

  const unkeyed = (): JsonValue[] =>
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
          aria-describedby={hintId}
          checked={on}
          onChange={(event) => onChange(event.target.checked ? keyed() : unkeyed())}
        />{' '}
        Translate each label in {name}
      </label>
      <p id={hintId} className="fs-prop-row__hint">
        The label is the text in the default language. Another language with no text for an entry
        shows its label too. Switching this off keeps the text in the document but not its link to
        the entries.
      </p>
      {on &&
        entries.map((entry, at) => {
          if (!isEntry(entry)) return null
          const label = typeof entry['label'] === 'string' ? entry['label'] : ''
          const key = keys[at]
          return (
            <fieldset key={at} className="fs-options-editor__row">
              <legend>{String(at + 1) + '. ' + label}</legend>
              <ul className="fs-binding__languages">
                {others.map((language, index) => {
                  const tag = languageTag(language)
                  const fieldId = id + '-' + String(at) + '-' + String(index) + '-' + tag
                  return (
                    <li key={String(index) + ':' + tag}>
                      <label htmlFor={fieldId}>{nameOf(language) || tag}</label>
                      <input
                        id={fieldId}
                        type="text"
                        dir={language.bidi}
                        placeholder={label}
                        value={key ? textFor(bundleFor(translations, tag), key) : ''}
                        onChange={(event) => {
                          // An entry added, or copied, after translating was switched on.
                          const target = key ?? keyMaker(seed, entries, translations)()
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
