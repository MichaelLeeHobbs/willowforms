import { describe, expect, it } from 'vitest'

import { ENGLISH } from './english.js'
import { word, wordingOf } from './words.js'
import type { DesignerWording } from './words.js'

const say = (
  language: string,
  words: DesignerWording['words'],
  what: ReturnType<typeof word>,
): string => wordingOf({ language, words }).say(what)

const pixels = (count: number): ReturnType<typeof word> => word('pane.pixels', { count })

describe('a sentence in the words a host gave', () => {
  it('puts each value where the translation has it', () => {
    expect(
      say(
        'de',
        { 'component.addedTo': 'In {container} liegt nun {component}.' },
        word('component.addedTo', { component: 'email', container: 'stack' }),
      ),
    ).toBe('In stack liegt nun email.')
  })

  it('does not read braces in a value as another name', () => {
    expect(
      say('de', {}, word('component.addedTo', { component: '{container}', container: 'x' })),
    ).toBe('{container} added to x.')
  })

  it('names a place by its phrase in English, and by its path in any other language', () => {
    const place = { phrase: "property label's kind on email", path: 'email.props.label.kind' }
    const needsText = word('documentProblem.needsText', { place })
    const german = { 'documentProblem.needsText': '{place} muss Text sein.' }
    expect(say('en-GB', {}, needsText)).toBe("property label's kind on email must be text.")
    expect(say('de', german, needsText)).toBe('email.props.label.kind muss Text sein.')
    expect(say('de', {}, needsText)).toBe("property label's kind on email must be text.")
  })

  it('says what a broken document holds where a name should be', () => {
    const said = [undefined, null, false, 5, ['a'], { key: 'b' }].map((type) =>
      say('en', {}, word('properties.notInKit', { type: type as unknown as string })),
    )
    expect(said).toEqual([
      'Type undefined is not in the active kit.',
      'Type null is not in the active kit.',
      'Type false is not in the active kit.',
      'Type 5 is not in the active kit.',
      'Type a is not in the active kit.',
      'Type [object Object] is not in the active kit.',
    ])
  })

  it('leaves a name it has no value for as the translator wrote it', () => {
    expect(
      say(
        'de',
        { 'component.removed': '{komponente} entfernt.' },
        word('component.removed', { component: 'email' }),
      ),
    ).toBe('{komponente} entfernt.')
  })

  it.each([undefined, '', '  '])('falls back to English for %j', (given) => {
    expect(say('de', { 'toolbar.undo': given }, word('toolbar.undo'))).toBe('Undo')
  })
})

describe('a counted entry', () => {
  const polish = {
    'pane.pixels': {
      one: '{count} piksel',
      few: '{count} piksele',
      many: '{count} pikseli',
      other: '{count} piksela',
    },
  }

  it.each([
    [1, '1 piksel'],
    [3, '3 piksele'],
    [5, '5 pikseli'],
    [1.5, '1.5 piksela'],
  ])('takes the plural form its language has for %d', (count, text) => {
    expect(say('pl', polish, pixels(count))).toBe(text)
  })

  it('uses `other` for a form the host left out', () => {
    expect(say('pl', { 'pane.pixels': { other: '{count} px' } }, pixels(1))).toBe('1 px')
  })

  it.each([
    ['en', 1000, '1000 px'],
    ['en', 1_000_000, '1,000,000 px'],
    ['de', 1_000_000, '1.000.000 px'],
    ['de_DE', 1_000_000, '1,000,000 px'],
  ])('groups the digits of a large count as %s does: %d', (language, count, text) => {
    expect(say(language, { 'pane.pixels': '{count} px' }, pixels(count))).toBe(text)
  })

  it('takes one string for every count', () => {
    expect(say('ja', { 'pane.pixels': '{count}ピクセル' }, pixels(1))).toBe('1ピクセル')
  })
})

describe('several names in one sentence', () => {
  const refused = word('dataType.refusesSeveral', {
    type: word('answer.yes'),
    choices: { allOf: ['A', 'B', word('answer.no')] },
  })
  const words = {
    'dataType.refusesSeveral': '{choices} ({type})',
    'answer.yes': '⟦1⟧',
    'answer.no': '⟦2⟧',
  }

  it.each([
    ['de', 'A, B und ⟦2⟧ (⟦1⟧)'],
    ['ja', 'A、B、⟦2⟧ (⟦1⟧)'],
    // Private use, and a tag `Intl` cannot parse: no list rules, so no English "and" either.
    ['qaa', 'A, B, ⟦2⟧ (⟦1⟧)'],
    ['de_DE', 'A, B, ⟦2⟧ (⟦1⟧)'],
  ])('are joined as %s joins them', (language, text) => {
    expect(say(language, words, refused)).toBe(text)
  })
})

describe('the language of the words', () => {
  // With an underscore, `Intl` throws.
  it('is kept when no browser can read its tag, and a missing word is still marked as English', () => {
    const wording = wordingOf({ language: 'de_DE', words: { 'toolbar.undo': 'Rückgängig' } })

    expect(wording.say(word('toolbar.undo'))).toBe('Rückgängig')
    expect(wording.sentence(word('toolbar.undo')).language).toBe('de_DE')
    expect(wording.sentence(word('toolbar.redo')).language).toBe('en')
    expect(wording.say(pixels(2))).toBe('2 pixels')
  })

  it('is the same for a missing word in another English', () => {
    const wording = wordingOf({ language: 'en-GB', words: {} })
    expect(wording.sentence(word('toolbar.redo')).language).toBe('en-GB')
  })
})

describe('the attributes of one element', () => {
  const given = { 'aria-label': word('toolbar.undo'), title: word('toolbar.redo') }

  it('are all in the host language when it has every word', () => {
    const { attrs } = wordingOf({
      language: 'de',
      words: { 'toolbar.undo': 'Zurück', 'toolbar.redo': 'Vor' },
    })
    expect(attrs(given)).toEqual({ 'aria-label': 'Zurück', title: 'Vor' })
  })

  it('are all in English, and marked, when it lacks one, because an element has one `lang`', () => {
    const { attrs } = wordingOf({ language: 'de', words: { 'toolbar.undo': 'Zurück' } })
    expect(attrs(given)).toEqual({ 'aria-label': 'Undo', title: 'Redo', lang: 'en' })
  })
})

describe('the attributes of one element that name another word', () => {
  const { attrs } = wordingOf({
    language: 'de',
    words: { 'rules.needsField': '{rule} (braucht ein Feld)' },
  })

  it('are in English when the host lacks only the word inside', () => {
    const rule = word('ruleName.matches')
    expect(attrs({ title: word('rules.needsField', { rule }) })).toEqual({
      title: 'Matches field (needs another field)',
      lang: 'en',
    })
  })

  it('are in the host language when its sentence leaves the missing word out', () => {
    const short = wordingOf({ language: 'de', words: { 'rules.needsField': 'braucht ein Feld' } })
    const rule = word('ruleName.matches')
    expect(short.attrs({ title: word('rules.needsField', { rule }) })).toEqual({
      title: 'braucht ein Feld',
    })
  })

  it('are in English when the word is one of a list', () => {
    const allOf = ['width', word('ruleName.matches')]
    expect(attrs({ title: word('rules.needsField', { rule: { allOf } }) })).toEqual({
      title: 'width and Matches field (needs another field)',
      lang: 'en',
    })
  })
})

describe('words of a right-to-left language', () => {
  const hebrew: DesignerWording = {
    language: 'he',
    words: { 'component.removed': '{component} הוסר.', 'starterText.statistic': 'נתון {number}' },
  }
  const isolated = (text: string): string =>
    String.fromCharCode(0x2068) + text + String.fromCharCode(0x2069)

  it('isolate a value, so that a key does not reorder its sentence', () => {
    const said = wordingOf(hebrew).say(word('component.removed', { component: 'email' }))
    expect(said).toBe(isolated('email') + ' הוסר.')
  })

  it('put no isolates into the form, or into a sentence that fell back to English', () => {
    const wording = wordingOf(hebrew)
    expect(wording.textForForm(word('starterText.statistic', { number: 2 }))).toBe('נתון 2')
    expect(wording.say(word('component.movedUp', { component: 'email' }))).toBe('email moved up.')
  })
})

it('has no key that is the start of another, so that a host can keep them as nested objects', () => {
  const keys = Object.keys(ENGLISH)
  const clashes = keys.filter((key) => keys.some((other) => other.startsWith(key + '.')))
  expect(clashes).toEqual([])
})
