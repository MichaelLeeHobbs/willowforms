import { useContext, useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { indexKit, isRecord } from '@willowforms/core'
import type { ActionRef, Effect, EventName, FormDocument, JsonValue, Kit } from '@willowforms/core'

import type { DesignerApi } from '../store.js'
import { focusAfter } from '../focus.js'
import { ActionFields } from './ActionFields.js'
import { BUILTIN_NAMES } from './names.js'
import { ParamsInput } from './ParamsInput.js'
import { RawEditing } from './rawEditing.js'
import { RemoveButton } from './RemoveButton.js'
import { Say, WordOption, useWording } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'
import { numberedWord, ordinals } from './text.js'

const BUILTINS: ReadonlyArray<{ name: Effect['kind']; params: Record<string, JsonValue> }> = [
  { name: 'setValue', params: { address: '', value: null } },
  { name: 'clearValue', params: { address: '' } },
  { name: 'focus', params: { nodeKey: '' } },
  { name: 'announce', params: { message: '' } },
  { name: 'setContext', params: { path: '', value: null } },
  { name: 'validate', params: {} },
  { name: 'emit', params: { event: '' } },
  { name: 'halt', params: {} },
]

const labelOf = (action: ActionRef): string | Word =>
  action.type === 'builtin' && Object.hasOwn(BUILTIN_NAMES, action.name)
    ? BUILTIN_NAMES[action.name as Effect['kind']]
    : // A host's document can hold any value here, and this row is where it is removed.
      String(action.name)

interface ActionRowProps {
  action: ActionRef
  /** Its label, numbered when the event holds another of the same one. */
  name: string | Word
  event: EventName
  document: FormDocument
  kit: Kit
  index: number
  count: number
  onChange: (next: ActionRef) => void
  onMove: (offset: -1 | 1) => void
  onRemove: () => void
}

function ActionRow({
  action,
  name,
  event,
  document,
  kit,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: ActionRowProps): ReactNode {
  const { attrs, say } = useWording()
  const id = useId()
  const spoken = word('action.onEvent', { action: name, event })
  const rawEditing = useContext(RawEditing)

  const moveButton = (offset: -1 | 1, label: Word, arrow: string): ReactNode => {
    const possible = index + offset >= 0 && index + offset < count
    return (
      <button
        type="button"
        data-fs-move={offset}
        {...attrs({ 'aria-label': label })}
        // Not `disabled`, which would drop focus at the last step.
        aria-disabled={!possible}
        onClick={(press) => {
          if (!possible) return
          const list = press.currentTarget.closest('ol')
          // The row is keyed by its action and its place, so this button goes when it moves.
          focusAfter(
            () => onMove(offset),
            () => [list?.children[index + offset]?.querySelector(`[data-fs-move="${offset}"]`)],
          )
        }}
      >
        {arrow}
      </button>
    )
  }

  return (
    <li>
      <div className="fs-action" role="group" aria-label={say(spoken)}>
        <div className="fs-action__head">
          <strong>
            <Say word={name} />
          </strong>
          <span>
            {moveButton(-1, word('action.moveUp', { action: spoken }), '↑')}
            {moveButton(1, word('action.moveDown', { action: spoken }), '↓')}
            <RemoveButton label={word('action.remove', { action: spoken })} onClick={onRemove} />
          </span>
        </div>
        <ActionFields action={action} document={document} kit={kit} onChange={onChange} />
        {(rawEditing || Object.keys(action.params ?? {}).length > 0) && (
          <details open={action.type === 'code'}>
            <summary>
              <Say word={word('action.advanced')} />
            </summary>
            <label htmlFor={id}>
              <Say word={word('action.parameters')} />
            </label>
            <ParamsInput
              id={id}
              params={action.params}
              onChange={(params) => onChange({ ...action, params })}
            />
          </details>
        )}
      </div>
    </li>
  )
}

export interface ActionsProps {
  api: DesignerApi
  kit: Kit
}

export function Actions({ api, kit }: ActionsProps): ReactNode {
  const { say } = useWording()
  const node = api.selectedNode
  const supported = useMemo(
    () => (node ? (indexKit(kit).get(node.type)?.events ?? []) : []),
    [kit, node],
  )
  const [picks, setPicks] = useState<Partial<Record<EventName, string>>>({})
  const storedActions: unknown = api.document.actions
  const actions = isRecord(storedActions) ? (storedActions as typeof api.document.actions) : {}

  if (!node || supported.length === 0)
    return (
      <p className="fs-empty">
        <Say word={word(node ? 'action.noEvents' : 'action.noSelection')} />
      </p>
    )

  const write = (event: EventName, refs: ActionRef[]): void => {
    api.setNodeEvents(node.key, { ...(node.events ?? {}), [event]: refs })
  }

  // A code action can be removed on the Settings tab after it is picked here.
  const pickFor = (event: EventName): string => {
    const pick = picks[event] ?? ''
    return pick.startsWith('code:') && !Object.hasOwn(actions, pick.slice('code:'.length))
      ? ''
      : pick
  }

  const add = (event: EventName): void => {
    const pick = pickFor(event)
    if (!pick) return
    const [type, ...nameParts] = pick.split(':')
    const name = nameParts.join(':')
    const builtin = BUILTINS.find((item) => item.name === name)
    const ref: ActionRef =
      type === 'builtin'
        ? { type: 'builtin', name, params: { ...(builtin?.params ?? {}) } }
        : { type: 'code', name, params: {} }
    write(event, [...(node.events?.[event] ?? []), ref])
    setPicks((current) => ({ ...current, [event]: '' }))
  }

  return (
    <div className="fs-actions">
      <p className="fs-rules__note">
        <Say word={word('action.hint')} />
      </p>
      {supported.map((event) => {
        const refs = node.events?.[event] ?? []
        const labels = refs.map(labelOf)
        const places = ordinals(labels.map(say))
        const pick = pickFor(event)
        return (
          <section key={event} className="fs-actions__event" data-fs-removes="">
            <h3 className="fs-rules__heading">
              {event} <span className="fs-rules__count">{refs.length}</span>
            </h3>
            {refs.length > 0 && (
              <ol className="fs-actions__list">
                {refs.map((ref, index) => (
                  <ActionRow
                    key={`${node.key}:${event}:${ref.type}:${ref.name}:${index}`}
                    action={ref}
                    name={numberedWord(labels[index] ?? ref.name, places[index])}
                    event={event}
                    document={api.document}
                    kit={kit}
                    index={index}
                    count={refs.length}
                    onChange={(next) =>
                      write(
                        event,
                        refs.map((item, at) => (at === index ? next : item)),
                      )
                    }
                    onMove={(offset) => {
                      const next = [...refs]
                      const target = index + offset
                      ;[next[index], next[target]] = [next[target]!, next[index]!]
                      write(event, next)
                    }}
                    onRemove={() =>
                      write(
                        event,
                        refs.filter((_, at) => at !== index),
                      )
                    }
                  />
                ))}
              </ol>
            )}
            <div className="fs-rules__add">
              <select
                aria-label={say(word('action.choose', { event }))}
                value={pick}
                onChange={(change) =>
                  setPicks((current) => ({ ...current, [event]: change.target.value }))
                }
              >
                <WordOption value="" word={word('action.none')} />
                <optgroup label={say(word('action.builtIn'))}>
                  {BUILTINS.map((item) => (
                    <WordOption
                      key={item.name}
                      value={`builtin:${item.name}`}
                      word={BUILTIN_NAMES[item.name]}
                    />
                  ))}
                </optgroup>
                {Object.keys(actions).length > 0 && (
                  <optgroup label={say(word('action.code'))}>
                    {Object.keys(actions)
                      .sort()
                      .map((name) => (
                        <option key={name} value={`code:${name}`}>
                          {name}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              {/* Not `disabled`: adding clears the pick, which would drop focus. */}
              <button type="button" aria-disabled={!pick} onClick={() => add(event)}>
                <Say word={word('action.add')} />
              </button>
            </div>
          </section>
        )
      })}
    </div>
  )
}
