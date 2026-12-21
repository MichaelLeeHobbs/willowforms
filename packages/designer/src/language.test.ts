import { describe, expect, it } from 'vitest'
import type { Language } from '@willowforms/core'

import { nameOf, spokenNames } from './language.js'

const english: Language = { code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }

describe('spokenNames', () => {
  const portuguese = (dialect: string): Language => ({
    code: 'pt',
    dialect,
    name: 'Portuguese',
    bidi: 'ltr',
  })

  it('adds the tag only where a name repeats', () => {
    expect(spokenNames([english, portuguese('BR'), portuguese('PT')])).toEqual([
      'English',
      'Portuguese pt-BR',
      'Portuguese pt-PT',
    ])
  })

  it('numbers a tag the document repeats, named or not', () => {
    const nameless: Language = { ...english, name: '' }
    expect(spokenNames([english, english])).toEqual(['English en-US 1', 'English en-US 2'])
    expect(spokenNames([nameless, nameless])).toEqual(['en-US 1', 'en-US 2'])
  })
})

describe('nameOf', () => {
  it("answers a language's name", () => {
    expect(nameOf(english)).toBe('English')
  })

  it('trims surrounding whitespace from the name', () => {
    expect(nameOf({ ...english, name: '  English (US)\t' })).toBe('English (US)')
  })

  it('answers the empty string for a whitespace-only name', () => {
    expect(nameOf({ ...english, name: '   ' })).toBe('')
  })

  it.each([
    ['absent', {}],
    ['undefined', { name: undefined }],
    ['null', { name: null }],
    ['a number', { name: 42 }],
    ['an object', { name: { en: 'English' } }],
  ])('answers the empty string when the name is %s', (_name, language) => {
    expect(nameOf(language)).toBe('')
  })
})
