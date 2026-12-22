import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { draw, useWording } from './words/Say.js'
import type { Message, Wording } from './words/words.js'

const ZERO_WIDTH_SPACE = String.fromCharCode(0x200b)

interface Sent {
  message: Message
  again: boolean
  wording: Wording | undefined
}

const NOTHING: Sent = { message: '', again: false, wording: undefined }

/**
 * An unchanged live region is never read out, so a message already on screen is sent again with a
 * zero-width space. Compared with what is on screen, not with the last message sent: clearing the
 * region and refilling it in one event changes nothing there.
 *
 * A new wording rewords a message that is still true, such as a refusal. `forgetOnNewWording` empties
 * the region instead, or it would read an old event out again.
 */
export function useAnnouncement({ forgetOnNewWording = false } = {}): [
  ReactNode,
  (message: Message) => void,
] {
  const wording = useWording()
  const [sent, setSent] = useState(NOTHING)
  // Dropped, not hidden: a host can switch back to the wording the message was sent in.
  if (forgetOnNewWording && sent !== NOTHING && sent.wording !== wording) setSent(NOTHING)
  const { message, again } = sent
  const text = wording.say(message) + (again ? ZERO_WIDTH_SPACE : '')

  const shown = useRef({ text, wording })
  useLayoutEffect(() => {
    shown.current = { text, wording }
  }, [text, wording])

  const announce = useCallback((next: Message) => {
    const said = shown.current.wording.say(next)
    setSent({
      message: next,
      again: said !== '' && said === shown.current.text,
      wording: shown.current.wording,
    })
  }, [])

  return [draw(wording, again ? [message, ZERO_WIDTH_SPACE].flat() : message), announce]
}
