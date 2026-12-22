import { languageTag } from '@willowforms/core'
import type { ComponentDef, Kit, Language, PropOption, PropSchema } from '@willowforms/core'
import { nameLanguage } from '@willowforms/core/internal'

import { numbered, ordinals } from './panels/text.js'
import { isEnglish } from './words/words.js'

/** What to mark a definition's label or hint with; `undefined` where it is in the interface's language. */
export type MarkName = (
  named: ComponentDef | PropSchema | PropOption,
  text: string,
) => string | undefined

export const markNames =
  (kit: Kit, interfaceLanguage: string): MarkName =>
  (named, text) =>
    nameLanguage(kit, named, text) ?? (isEnglish(interfaceLanguage) ? undefined : 'en')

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
