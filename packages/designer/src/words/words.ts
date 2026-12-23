import { isRecord } from '@willowforms/core'
import { countText } from '@willowforms/core/internal'
import type { Place, PlaceholdersIn, Problem } from '@willowforms/core/internal'

import { ENGLISH } from './english.js'

/** One entry in the plural forms its language has, as `Intl.PluralRules` names them. */
export type CountedWords = { readonly other: string } & {
  readonly [Form in Exclude<Intl.LDMLPluralRule, 'other'>]?: string | undefined
}

export type WordKey = keyof typeof ENGLISH

/** Every word of the designer's own interface. An entry that holds a `{count}` can give plural forms. */
export type DesignerWords = {
  readonly [K in WordKey]: 'count' extends PlaceholdersOf<K> ? string | CountedWords : string
}

export interface DesignerWording {
  /** The BCP 47 language tag of `words`. */
  language: string
  /** A key left out, or left blank, shows in English, marked as English where the mark covers nothing else. */
  words: { readonly [K in WordKey]?: DesignerWords[K] | undefined }
}

/** Something the interface says, kept as data until it is drawn, when its language is known. */
export interface Word {
  readonly key: WordKey
  readonly values: Readonly<Record<string, Fill>>
}

/** A value that is itself interface text is passed as a `Word`, so that it is translated and marked. */
export type Fill = string | number | Word | Listed | Place

/** Several names, joined as the language joins a list. `plain` leaves out its "and". */
interface Listed {
  readonly allOf: readonly (string | Word)[]
  readonly plain?: boolean
}

/** Interface text, the author's or the kit's own text, or a run of both. */
export type Message = string | Word | readonly (string | Word)[]

type PlaceholdersOf<K extends WordKey> = K extends WordKey
  ? (typeof ENGLISH)[K] extends { readonly other: infer Text }
    ? 'count' | PlaceholdersIn<Text>
    : PlaceholdersIn<(typeof ENGLISH)[K]>
  : never

type ValuesOf<K extends WordKey> = {
  readonly [Name in PlaceholdersOf<K>]: Name extends 'count' ? number : Fill
}

/** A `Word` passed as a value is a name shown on screen, never a clause: grammar does not survive gluing. */
export function word<K extends WordKey>(
  key: K,
  ...[values]: [PlaceholdersOf<K>] extends [never] ? [] : [ValuesOf<K>]
): Word {
  return { key, values: values ?? {} }
}

/** Why core refused something. Its tables are part of the designer's. */
export const wordOf = ({ reason, values }: Problem): Word => ({
  key: reason as WordKey,
  values: Object.fromEntries(
    Object.entries(values).map(([name, value]) => [
      name,
      typeof value === 'object' && 'reason' in value ? wordOf(value) : value,
    ]),
  ),
})

type Part = string | { readonly name: string; readonly value: string | Word }

interface Sentence {
  readonly parts: readonly Part[]
  readonly language: string
}

type Named = Readonly<Record<string, Message | undefined>>

export interface Wording {
  readonly language: string
  readonly directionOf: (language: string) => 'ltr' | 'rtl'
  readonly sentence: (word: Word) => Sentence
  readonly say: (message: Message) => string
  /** For text written into the form, which no direction marks may enter. */
  readonly textForForm: (word: Word) => string
  /**
   * The attributes of one element, all in one language, with its `lang` when that is a fallback. Only
   * for an element whose text, if it holds any, states its own `lang`: this one would mark it as well.
   */
  readonly attrs: <Given extends Named>(
    given: Given,
  ) => { [Name in keyof Given]: string | undefined } & { lang?: string }
}

export const isEnglish = (language: string): boolean => /^en(-|$)/i.test(language)

const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const FIRST_STRONG_ISOLATE = String.fromCharCode(0x2068)
const POP_ISOLATE = String.fromCharCode(0x2069)

/** `Intl` throws on a tag it cannot parse, such as `de_DE`, and a host's mistake must not close the designer. */
function pluralsOf(language: string): Intl.PluralRules {
  try {
    return new Intl.PluralRules([language, 'en'])
  } catch {
    return new Intl.PluralRules('en')
  }
}

const textsIn = (entry: unknown): unknown[] => (isRecord(entry) ? Object.values(entry) : [entry])

/** The template to use, or nothing for an entry the host left out, left blank or got wrong. */
function templateOf(entry: unknown, plurals: Intl.PluralRules, count: unknown): string | undefined {
  const forms = isRecord(entry)
    ? [typeof count === 'number' && entry[plurals.select(count)], entry['other']]
    : [entry]
  return forms.find((form): form is string => typeof form === 'string' && form.trim() !== '')
}

/** A host's document can lack a name, or hold any value in its place. */
const textOf = (value: unknown): string => String(value)

const ENGLISH_PLURALS = pluralsOf('en')

/** Where `Intl` has no list rules for the language, commas alone: a borrowed "and" would be English. */
function listFormatOf(language: string, plain = false): Intl.ListFormat {
  // `en-GB` writes no comma before the last "and".
  const wanted = language === 'en' ? 'en-GB' : language
  try {
    if (!plain && Intl.ListFormat.supportedLocalesOf(wanted).length > 0)
      return new Intl.ListFormat(wanted)
  } catch {
    // Not a language tag.
  }
  return new Intl.ListFormat('en-GB', { type: 'unit' })
}

export function wordingOf({ language, words: given }: DesignerWording): Wording {
  // A table a host loads can fail to arrive.
  const words: DesignerWording['words'] = isRecord(given) ? given : {}
  const plurals = pluralsOf(language)
  const fallback = isEnglish(language) ? language : 'en'
  const rightToLeft = Object.values(words)
    .flatMap(textsIn)
    .some((text) => typeof text === 'string' && RIGHT_TO_LEFT.test(text))

  const read = (
    { key, values }: Word,
    inEnglish = false,
  ): { template: string; language: string } => {
    const own = inEnglish ? undefined : templateOf(words[key], plurals, values['count'])
    return own === undefined
      ? {
          template: templateOf(ENGLISH[key], ENGLISH_PLURALS, values['count']) ?? key,
          language: fallback,
        }
      : { template: own, language }
  }

  const valueParts = (
    name: string,
    value: Fill | boolean | null | undefined,
    used: string,
  ): Part[] => {
    if (name === 'count' && typeof value === 'number')
      return [{ name, value: countText(value, used) }]
    const asItIs = [{ name, value: textOf(value) }]
    if (typeof value === 'string') return asItIs
    if (typeof value !== 'object' || value === null) return asItIs
    if (isWord(value)) return [{ name, value }]
    // A phrase inside a sentence is a clause in any language but the one it was written for.
    if ('phrase' in value) return [{ name, value: isEnglish(used) ? value.phrase : value.path }]
    if (!('allOf' in value)) return asItIs
    const { allOf, plain } = value
    return listFormatOf(used, plain)
      .formatToParts(allOf.map((_, at) => String(at)))
      .map((part) =>
        part.type === 'element' ? { name, value: allOf[Number(part.value)] ?? '' } : part.value,
      )
  }

  const partsOf = ({ values }: Word, template: string, used: string): Part[] =>
    // A name with no value stays as written, as in `fillText`, so a translator's typo shows.
    template.split(/\{(\w+)\}/).flatMap((piece, at): Part[] => {
      if (at % 2 === 0) return [piece]
      return Object.hasOwn(values, piece)
        ? valueParts(piece, values[piece], used)
        : ['{' + piece + '}']
    })

  const isolate = (parts: Part[]): Part[] =>
    parts.flatMap((part) =>
      typeof part === 'string' ? [part] : [FIRST_STRONG_ISOLATE, part, POP_ISOLATE],
    )

  const sentence = (word: Word, inEnglish = false): Sentence => {
    const { template, language: used } = read(word, inEnglish)
    const parts = partsOf(word, template, used)
    return { parts: rightToLeft && used === language ? isolate(parts) : parts, language: used }
  }

  const plain = (parts: readonly Part[], inEnglish: boolean): string =>
    parts
      .map((part) => {
        if (typeof part === 'string') return part
        return typeof part.value === 'string' ? part.value : sayWord(part.value, inEnglish)
      })
      .join('')

  const sayWord = (word: Word, inEnglish: boolean): string =>
    plain(sentence(word, inEnglish).parts, inEnglish)

  const sayIn = (message: Message, inEnglish: boolean): string => {
    if (typeof message === 'string') return message
    if (isWord(message)) return sayWord(message, inEnglish)
    return message.map((each) => sayIn(each, inEnglish)).join('')
  }

  /** Every word drawn for a message, those inside the values its sentence uses too. */
  const wordsIn = (said: unknown): Word[] => {
    if (Array.isArray(said)) return said.flatMap(wordsIn)
    if (!isRecord(said)) return []
    if (!isWord(said)) return wordsIn(said['allOf'])
    const { template } = read(said)
    const used = Object.entries(said.values).filter(([name]) => template.includes('{' + name + '}'))
    return [said, ...used.flatMap(([, value]) => wordsIn(value))]
  }

  return {
    language,
    directionOf: (used) => (rightToLeft && used === language ? 'rtl' : 'ltr'),
    sentence: (word) => sentence(word),
    say: (message) => sayIn(message, false),
    textForForm: (word) => {
      const { template, language: used } = read(word)
      return plain(partsOf(word, template, used), false)
    },
    attrs: (given) => {
      const inEnglish = Object.values(given)
        .flatMap(wordsIn)
        .some((each) => read(each).language !== language)
      const said = Object.fromEntries(
        Object.entries(given).map(([name, message]) => [
          name,
          message === undefined ? undefined : sayIn(message, inEnglish),
        ]),
      )
      return { ...said, ...(inEnglish ? { lang: fallback } : {}) } as ReturnType<Wording['attrs']>
    },
  } as Wording
}

export const isWord = (value: object): value is Word => 'key' in value && 'values' in value

export const ENGLISH_WORDING = wordingOf({ language: 'en', words: {} })
