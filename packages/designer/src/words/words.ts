import { ENGLISH } from './english.js'

/** One entry in the plural forms its language has, as `Intl.PluralRules` names them. */
export type CountedWords = { readonly other: string } & {
  readonly [Form in Exclude<Intl.LDMLPluralRule, 'other'>]?: string | undefined
}

export type WordKey = keyof typeof ENGLISH

/** Every word of the designer's own interface. An entry that holds a `{count}` can give plural forms. */
type DesignerWords = {
  readonly [K in WordKey]: (typeof ENGLISH)[K] extends string ? string : string | CountedWords
}

export interface DesignerWording {
  /** The BCP 47 language tag of `words`. */
  language: string
  /** A key left out, or left blank, shows in English and is marked as English. */
  words: { readonly [K in WordKey]?: DesignerWords[K] | undefined }
}

/** Something the interface says, kept as data until it is drawn, when its language is known. */
export interface Word {
  readonly key: WordKey
  readonly values: Readonly<Record<string, Fill>>
}

/** A value that is itself interface text is passed as a `Word`, so that it is translated and marked. */
type Fill = string | number | Word

/** Interface text, the author's or the kit's own text, or a run of both. */
export type Message = string | Word | readonly (string | Word)[]

type PlaceholdersIn<Text> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | PlaceholdersIn<Rest>
  : never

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
   * for an element that holds no text of its own, which the `lang` would mark as well.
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

const textsIn = (entry: unknown): unknown[] =>
  typeof entry === 'object' && entry !== null ? Object.values(entry) : [entry]

/** The template to use, or nothing for an entry the host left out, left blank or got wrong. */
function templateOf(entry: unknown, plurals: Intl.PluralRules, count: unknown): string | undefined {
  const forms =
    typeof entry === 'object' && entry !== null
      ? [
          typeof count === 'number' && Reflect.get(entry, plurals.select(count)),
          Reflect.get(entry, 'other'),
        ]
      : [entry]
  return forms.find((form): form is string => typeof form === 'string' && form.trim() !== '')
}

const ENGLISH_PLURALS = pluralsOf('en')

export function wordingOf({ language, words }: DesignerWording): Wording {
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

  const partsOf = ({ values }: Word, template: string): Part[] =>
    // A name with no value stays as written, as in `fillText`, so a translator's typo shows.
    template.split(/\{(\w+)\}/).map((piece, at) => {
      if (at % 2 === 0) return piece
      const value = Object.hasOwn(values, piece) ? values[piece] : undefined
      if (value === undefined) return '{' + piece + '}'
      return { name: piece, value: typeof value === 'number' ? String(value) : value }
    })

  const isolate = (parts: Part[]): Part[] =>
    parts.flatMap((part) =>
      typeof part === 'string' ? [part] : [FIRST_STRONG_ISOLATE, part, POP_ISOLATE],
    )

  const sentence = (word: Word, inEnglish = false): Sentence => {
    const { template, language: used } = read(word, inEnglish)
    const parts = partsOf(word, template)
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

  const wordsIn = (message: Message | undefined): Word[] => {
    if (message === undefined || typeof message === 'string') return []
    return isWord(message) ? [message] : message.flatMap(wordsIn)
  }

  return {
    language,
    directionOf: (used) => (rightToLeft && used === language ? 'rtl' : 'ltr'),
    sentence: (word) => sentence(word),
    say: (message) => sayIn(message, false),
    textForForm: (word) => plain(partsOf(word, read(word).template), false),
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

export const isWord = (message: Exclude<Message, string>): message is Word => 'key' in message

export const ENGLISH_WORDING = wordingOf({ language: 'en', words: {} })
