import { describe, expect, it } from 'vitest'

import { createDocument } from './factory.js'
import { findLanguage, isLanguage, languageTag, languagesOf } from './language.js'

describe('isLanguage', () => {
  const english = { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }

  it('accepts a whitespace-only name, which is still a valid language', () => {
    expect(isLanguage({ ...english, name: '   ' })).toBe(true)
  })

  it.each([
    ['null', null],
    ['an array', [english]],
    ['an empty code', { ...english, code: '' }],
    ['a missing name', { ...english, name: undefined }],
    ['a direction that is neither', { ...english, bidi: 'auto' }],
    ['a dialect that is not text', { ...english, dialect: 1 }],
  ])('refuses %s', (_name, value) => {
    expect(isLanguage(value)).toBe(false)
  })
})

describe('languagesOf', () => {
  it('drops the entries that are not languages and keeps the rest in order', () => {
    const document = createDocument('Languages', 'languages')
    const arabic = { code: 'ar', name: 'Arabic', bidi: 'rtl' as const }
    ;(document as { languages: unknown }).languages = [null, ...document.languages, 7, arabic]

    expect(languagesOf(document).map(languageTag)).toEqual(['en-US', 'ar'])
  })

  it('answers no languages when the list is not an array', () => {
    const document = createDocument('Languages', 'languages')
    ;(document as { languages: unknown }).languages = { en: true }

    expect(languagesOf(document)).toEqual([])
  })
})

describe('languageTag and an empty dialect', () => {
  it('reads an empty dialect as no dialect', () => {
    expect(languageTag({ code: 'en', dialect: '', name: 'English', bidi: 'ltr' })).toBe('en')
  })

  it('still uses a dialect that is one', () => {
    expect(languageTag({ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' })).toBe('en-US')
  })

  it('finds the language a document names', () => {
    const languages = [{ code: 'en', dialect: '', name: 'English', bidi: 'ltr' as const }]
    expect(findLanguage(languages, 'en')?.code).toBe('en')
    expect(findLanguage(languages, 'en-')).toBeUndefined()
  })
})

/*
 * A dialect makes the tag (`en-US`) differ from the code. With two dialects of
 * one code, matching on the code would pick the wrong entry.
 */
describe('findLanguage across dialects of one code', () => {
  const languages = [
    { code: 'en', dialect: 'US', name: 'English (US)', bidi: 'ltr' as const },
    { code: 'en', dialect: 'GB', name: 'English (UK)', bidi: 'ltr' as const },
    { code: 'ar', dialect: '', name: 'Arabic', bidi: 'rtl' as const },
  ]

  it('matches on the tag, not on the code', () => {
    expect(findLanguage(languages, 'en-US')?.name).toBe('English (US)')
    expect(findLanguage(languages, 'en-GB')?.name).toBe('English (UK)')
  })

  it('does not answer a bare code that no entry carries', () => {
    expect(findLanguage(languages, 'en')).toBeUndefined()
  })

  it('still matches an entry that genuinely has no dialect', () => {
    expect(findLanguage(languages, 'ar')?.name).toBe('Arabic')
    expect(findLanguage(languages, 'ar-EG')).toBeUndefined()
  })
})
