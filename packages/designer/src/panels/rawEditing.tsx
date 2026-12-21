import { createContext } from 'react'
import type { ReactNode } from 'react'
import type { JsonValue } from '@willowforms/core'

/** The Designer's `rawEditing` prop: false makes CSS, expressions and JSON read-only or absent. */
export const RawEditing = createContext(true)

/** Whether an author can enter a value only as JSON, so one lost cannot be put back without it. */
export const heldAsJson = (value: JsonValue): boolean => value !== null && typeof value === 'object'

/** Says why the box beside it cannot be typed in. */
export function ReadOnlyNote({
  id,
  what,
}: {
  id: string
  what: 'expressions' | 'JSON' | 'code'
}): ReactNode {
  return (
    <p id={id} className="fs-prop-row__hint">
      Read-only: editing {what} is turned off here.
    </p>
  )
}
