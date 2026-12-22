import { languageTag } from '@willowforms/core'
import type { Kit, Language } from '@willowforms/core'

import { numbered, ordinals } from './panels/text.js'
import { isEnglish } from './words/words.js'

/** What to mark a kit's names with inside the interface; `undefined` where they are in its language. */
export function kitLanguage(kit: Kit, interfaceLanguage: string): string | undefined {
  if (kit.language === undefined) return isEnglish(interfaceLanguage) ? undefined : 'en'
  return kit.language
}

/** What each language's controls call it. No two are alike, even where a document repeats a tag. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function spokenNames(languages: Language[]): string[] {
  const names = languages.map(nameOf)
  const told = languages.map((language, at) => {
    const name = names[at] ?? ''
    const tag = languageTag(language)
    if (name === '') return tag
    return names.indexOf(name) === names.lastIndexOf(name) ? name : name + ' ' + tag
  })
  const counts = ordinals(told)
  return told.map((name, at) => numbered(name, counts[at]))
}

/** A nameless language is supported, not broken; callers fall back to its tag. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function nameOf(language: { name?: unknown }): string {
  return typeof language.name === 'string' ? language.name.trim() : ''
}
