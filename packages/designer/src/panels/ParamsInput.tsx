import { useContext } from 'react'
import type { ReactNode } from 'react'
import { isRecord } from '@willowforms/core'
import type { JsonValue } from '@willowforms/core'

import { DraftInput } from './DraftInput.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'
import { RawEditing, ReadOnlyNote } from './rawEditing.js'
import { paramsText } from './text.js'

type Params = Record<string, JsonValue>

function readParams(text: string): { params: Params } | { reason: Word } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { reason: word('parameters.notJson') }
  }
  return isRecord(parsed) ? { params: parsed as Params } : { reason: word('parameters.notObject') }
}

/** An action's parameters as JSON text. */
// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function ParamsInput({
  id,
  params,
  onChange,
}: {
  id: string
  params: Params | undefined
  onChange: (next: Params) => void
}): ReactNode {
  const readOnly = !useContext(RawEditing)
  const noteId = id + '-read-only'
  return (
    <>
      <DraftInput
        id={id}
        readOnly={readOnly}
        hintId={readOnly ? noteId : undefined}
        className="fs-code__area"
        rows={4}
        keepRefused
        value={paramsText(params)}
        // Spelled as the stored text is, so respacing alone is no edit.
        normalize={(draft) => {
          const read = readParams(draft)
          return 'params' in read ? paramsText(read.params) : draft
        }}
        onCommit={(draft) => {
          const read = readParams(draft)
          if ('reason' in read) return { ok: false, reason: read.reason }
          onChange(read.params)
          return { ok: true }
        }}
      />
      {readOnly && <ReadOnlyNote id={noteId} what="JSON" />}
    </>
  )
}
