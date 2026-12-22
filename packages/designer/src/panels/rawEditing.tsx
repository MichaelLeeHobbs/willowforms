import { createContext } from 'react'
import type { ReactNode } from 'react'
import type { JsonValue } from '@willowforms/core'

import { Say } from '../words/Say.js'
import { word } from '../words/words.js'

/** The Designer's `rawEditing` prop: false makes CSS, expressions and JSON read-only or absent. */
export const RawEditing = createContext(true)

/** Whether an author can enter a value only as JSON, so one lost cannot be put back without it. */
export const heldAsJson = (value: JsonValue): boolean => value !== null && typeof value === 'object'

const READ_ONLY = {
  expressions: word('readOnly.expressions'),
  JSON: word('readOnly.json'),
  code: word('readOnly.code'),
}

/** Says why the box beside it cannot be typed in. */
export function ReadOnlyNote({
  id,
  what,
}: {
  id: string
  what: keyof typeof READ_ONLY
}): ReactNode {
  return (
    <p id={id} className="fs-prop-row__hint">
      <Say word={READ_ONLY[what]} />
    </p>
  )
}
