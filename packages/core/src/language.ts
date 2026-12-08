import type { FormDocument, Language } from './types.js'

export function languageTag(language: Language): string {
  return typeof language.dialect === 'string' && language.dialect
    ? language.code + '-' + language.dialect
    : language.code
}

export function findLanguage(languages: Language[], tag: string): Language | undefined {
  return languages.find((language) => languageTag(language) === tag)
}

/**
 * A document that has not passed `loadDocument` can hold anything, and `languageTag` reads
 * `.code` unguarded and throws on a `null` entry, so code handed such a document reads
 * languages through this or `languagesOf`.
 */
export function isLanguage(language: unknown): language is Language {
  if (!language || typeof language !== 'object' || Array.isArray(language)) return false

  const shape = language as { code?: unknown; dialect?: unknown; name?: unknown; bidi?: unknown }

  if (typeof shape.code !== 'string' || shape.code === '') return false
  if (typeof shape.name !== 'string') return false
  if (shape.bidi !== 'ltr' && shape.bidi !== 'rtl') return false
  if (shape.dialect !== undefined && typeof shape.dialect !== 'string') return false

  return true
}

/** Filtered, not rewritten: reading drops nothing from the document; only an edit writes this list back. */
export function languagesOf(document: FormDocument): Language[] {
  return Array.isArray(document.languages) ? document.languages.filter(isLanguage) : []
}
