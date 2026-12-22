import { useContext, useId, useState } from 'react'
import type { ReactNode } from 'react'
import type { ComponentNode, JsonValue } from '@willowforms/core'
import {
  isRecord,
  jsonToString,
  optionEntry,
  optionValue,
  optionsWithItems,
} from '@willowforms/core'

import { DraftInput } from './DraftInput.js'
import { RawEditing, ReadOnlyNote } from './rawEditing.js'
import { RemoveButton } from './RemoveButton.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word } from '../words/words.js'

export function OptionsEditor({
  id,
  labelledBy,
  hintId,
  value,
  node,
  language,
  onChange,
}: {
  id: string
  /** The element naming the group. A row label cannot: the group holds many controls. */
  labelledBy: string
  hintId?: string | undefined
  value: JsonValue | undefined
  node?: ComponentNode
  /** The language the labels are written in. */
  language?: string
  onChange: (value: JsonValue) => void
}): ReactNode {
  const { attrs, textForForm } = useWording()
  const [order, setOrder] = useState('fixed')
  const serialized = JSON.stringify(value)
  const [seen, setSeen] = useState(serialized)
  if (seen !== serialized) {
    setSeen(serialized)
    setOrder('fixed')
  }
  const options = Array.isArray(value) ? value : []
  const listed = node ? optionsWithItems(node, options) : options
  const entries = options.map((item, index) => {
    const entry = optionEntry(item, index, listed)
    return isRecord(item)
      ? {
          ...item,
          label: entry.label,
          value: item['value'] === undefined ? optionValue(listed, entry.value) : item['value'],
        }
      : { label: entry.label, value: optionValue(listed, entry.value) }
  })
  const save = (next: typeof entries): void => {
    setOrder('fixed')
    onChange(next)
  }
  return (
    <div
      id={id}
      className="fs-options-editor"
      data-fs-removes=""
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={hintId}
    >
      <label htmlFor={id + '-order'}>
        <Say word={word('choice.order')} />
      </label>
      <select
        id={id + '-order'}
        value={order}
        onChange={(event) => {
          const next = event.target.value
          setOrder(next)
          if (next !== 'fixed') {
            const sorted = [...entries].sort(
              (a, b) =>
                a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' }) *
                (next === 'az' ? 1 : -1),
            )
            setSeen(JSON.stringify(sorted))
            onChange(sorted)
          }
        }}
      >
        <WordOption value="fixed" word={word('choice.fixed')} />
        <WordOption value="az" word={word('choice.ascending')} />
        <WordOption value="za" word={word('choice.descending')} />
      </select>
      {entries.length === 0 && (
        <p className="fs-prop-row__hint">
          <Say word={word('choice.none')} />
        </p>
      )}
      {entries.map((entry, index) => (
        <fieldset key={index} className="fs-options-editor__row">
          <legend>
            <Say word={word('choice.number', { number: index + 1 })} />
          </legend>
          <label>
            <Say word={word('choice.label')} />
            <input
              lang={language}
              value={entry.label}
              onChange={(event) =>
                save(
                  entries.map((item, at) =>
                    at === index ? { ...item, label: event.target.value } : item,
                  ),
                )
              }
            />
          </label>
          <OptionValue
            value={entry.value}
            onChange={(next) =>
              save(entries.map((item, at) => (at === index ? { ...item, value: next } : item)))
            }
          />
          <div className="fs-options-editor__actions">
            {([-1, 1] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                disabled={!entries[index + direction]}
                {...attrs({
                  'aria-label': word(direction < 0 ? 'choice.moveUp' : 'choice.moveDown', {
                    number: index + 1,
                  }),
                })}
                onClick={() => {
                  const next = [...entries]
                  const other = next[index + direction]!
                  next[index + direction] = entry
                  next[index] = other
                  save(next)
                }}
              >
                {direction < 0 ? '↑' : '↓'}
              </button>
            ))}
            <RemoveButton
              label={word('choice.remove', { number: index + 1 })}
              onClick={() => save(entries.filter((_, at) => at !== index))}
            />
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        data-fs-add=""
        onClick={() => {
          let name = `option${entries.length + 1}`
          while (entries.some((entry) => jsonToString(entry.value) === name)) name += '_'
          const label = textForForm(word('starterText.choice', { number: entries.length + 1 }))
          save([...entries, { label, value: name }])
        }}
      >
        <Say word={word('choice.add')} />
      </button>
    </div>
  )
}

/** Undefined, which JSON cannot hold, for text that is not JSON. */
function readJson(text: string): JsonValue | undefined {
  try {
    return JSON.parse(text) as JsonValue
  } catch {
    return undefined
  }
}

function OptionValue({
  value,
  onChange,
}: {
  value: JsonValue
  onChange: (value: JsonValue) => void
}): ReactNode {
  const id = useId()
  const type = value === null ? 'null' : typeof value
  const locked = !useContext(RawEditing) && type === 'object'
  return (
    <>
      <label>
        <Say word={word('choice.valueType')} />
        <select
          value={type}
          disabled={locked}
          onChange={(event) => {
            const next = event.target.value
            onChange(
              next === 'string'
                ? jsonToString(value)
                : next === 'number'
                  ? 0
                  : next === 'boolean'
                    ? false
                    : null,
            )
          }}
        >
          <WordOption value="string" word={word('valueType.text')} />
          <WordOption value="number" word={word('valueType.number')} />
          <WordOption value="boolean" word={word('valueType.yesNo')} />
          <WordOption value="null" word={word('valueType.empty')} />
          {type === 'object' && <WordOption value="object" word={word('valueType.json')} />}
        </select>
      </label>
      {type === 'boolean' ? (
        <label>
          <Say word={word('choice.value')} />
          <select
            value={jsonToString(value)}
            onChange={(event) => onChange(event.target.value === 'true')}
          >
            <WordOption value="false" word={word('answer.no')} />
            <WordOption value="true" word={word('answer.yes')} />
          </select>
        </label>
      ) : type === 'string' ? (
        <label>
          <Say word={word('choice.value')} />
          <input value={jsonToString(value)} onChange={(event) => onChange(event.target.value)} />
        </label>
      ) : (
        type !== 'null' && (
          <>
            <label htmlFor={id}>
              <Say word={word('choice.value')} />
            </label>
            <DraftInput
              key={type}
              id={id}
              value={JSON.stringify(value)}
              readOnly={locked}
              hintId={locked ? id + '-read-only' : undefined}
              keepRefused
              onCommit={(draft) => {
                const parsed = readJson(draft)
                if (type === 'number' ? !Number.isFinite(parsed) : parsed === undefined)
                  return {
                    ok: false,
                    reason: word(type === 'number' ? 'choice.notNumber' : 'choice.notJson'),
                  }
                if (JSON.stringify(parsed) !== JSON.stringify(value)) onChange(parsed as JsonValue)
                return { ok: true }
              }}
            />
            {locked && <ReadOnlyNote id={id + '-read-only'} what="JSON" />}
          </>
        )
      )}
    </>
  )
}
