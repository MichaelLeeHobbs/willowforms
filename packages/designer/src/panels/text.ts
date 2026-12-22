import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

/**
 * The number each repeated name takes, so that no two rows read alike. A name from a pasted
 * document can already read like a number, as `x 1`.
 */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function ordinals(names: string[]): (number | undefined)[] {
  const taken = new Set(names)
  const last = new Map<string, number>()
  return names.map((name) => {
    if (names.indexOf(name) === names.lastIndexOf(name)) return undefined
    let ordinal = (last.get(name) ?? 0) + 1
    while (taken.has(numbered(name, ordinal))) ordinal++
    last.set(name, ordinal)
    return ordinal
  })
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function numbered(name: string, ordinal: number | undefined): string {
  return ordinal === undefined ? name : name + ' ' + String(ordinal)
}

/** `numbered` for a name that may be the designer's own. */
export function numberedWord(name: string | Word, ordinal: number | undefined): string | Word {
  return ordinal === undefined ? name : word('name.numbered', { name, number: ordinal })
}

/**
 * Never throws: it runs while rendering, and a document can carry parameters
 * `JSON.stringify` refuses.
 */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function paramsText(value: unknown): string {
  try {
    return JSON.stringify(value ?? {}, null, 2) ?? '{}'
  } catch {
    return '{}'
  }
}
