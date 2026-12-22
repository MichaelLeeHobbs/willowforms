import { Fragment, createContext, createElement, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { ENGLISH_WORDING, isWord, wordingOf } from './words.js'
import type { DesignerWording, Message, Word, Wording } from './words.js'

const WordingContext = createContext<Wording>(ENGLISH_WORDING)

export const useWording = (): Wording => useContext(WordingContext)

/**
 * A host may write its wording inline, a new object on every render. Only different words are a new
 * wording: a live region empties when the wording changes, so it would otherwise lose every message.
 */
export function WordingProvider({
  wording,
  children,
}: {
  wording: DesignerWording | undefined
  children: ReactNode
}): ReactNode {
  const [held, setHeld] = useState(wording)
  if (wording !== held && JSON.stringify(wording) !== JSON.stringify(held)) setHeld(wording)
  const resolved = useMemo(() => (held ? wordingOf(held) : ENGLISH_WORDING), [held])
  return <WordingContext.Provider value={resolved}>{children}</WordingContext.Provider>
}

/** Elements drawn around a value, by its name in the sentence or in a name inside it. */
type Wrap = Readonly<Record<string, 'strong' | 'code'>>

/** One string where it can be, because a test or a screen reader sees two text nodes as two texts. */
function joined(pieces: readonly ReactNode[]): ReactNode {
  const nodes: ReactNode[] = []
  for (const piece of pieces) {
    const last = nodes.at(-1)
    if (typeof piece === 'string' && typeof last === 'string')
      nodes[nodes.length - 1] = last + piece
    else if (piece !== '') nodes.push(piece)
  }
  return nodes.length > 1 ? createElement(Fragment, null, ...nodes) : (nodes[0] ?? '')
}

function drawWord(wording: Wording, word: Word, within: string, wrap: Wrap): ReactNode {
  const { parts, language } = wording.sentence(word)
  const drawn = joined(
    parts.map((part) => {
      if (typeof part === 'string') return part
      const value =
        typeof part.value === 'string' ? part.value : drawWord(wording, part.value, language, wrap)
      const tag = wrap[part.name]
      return tag ? createElement(tag, null, value) : value
    }),
  )
  return language === within ? (
    drawn
  ) : (
    <span lang={language} dir={wording.directionOf(language)}>
      {drawn}
    </span>
  )
}

export function draw(wording: Wording, message: Message, wrap: Wrap = {}): ReactNode {
  if (typeof message === 'string') return message
  if (isWord(message)) return drawWord(wording, message, wording.language, wrap)
  return joined(message.map((each) => draw(wording, each, wrap)))
}

/** Interface text on the screen, marked as English where the host's language has no word for it. */
export function Say({ word, wrap }: { word: Message; wrap?: Wrap }): ReactNode {
  return draw(useWording(), word, wrap)
}

/**
 * An `option` holds no element, so its own `lang` marks a fallback. One element here takes `lang` for
 * that reason only: anywhere else `Say` marks it.
 */
export function WordOption({
  value,
  word,
  disabled,
}: {
  value: string
  word: Word
  disabled?: boolean
}): ReactNode {
  const wording = useWording()
  const { language } = wording.sentence(word)
  return (
    <option
      value={value}
      disabled={disabled}
      {...(language === wording.language ? {} : { lang: language })}
    >
      {wording.say(word)}
    </option>
  )
}
