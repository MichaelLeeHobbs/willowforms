import { useContext, useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { dataKeyOf, flatten, indexKit, isRecord } from '@willowforms/core'
import { optionItemsOf, isRowScope } from '@willowforms/core/internal'
import type {
  ActionRef,
  ComponentNode,
  FormDocument,
  JsonValue,
  Kit,
  PropOption,
} from '@willowforms/core'

import type { RenameResult } from '../store.js'
import { focusAfter } from '../focus.js'
import { DraftInput } from './DraftInput.js'
import { ownText, withText } from './names.js'
import { heldAsJson, RawEditing, ReadOnlyNote } from './rawEditing.js'
import { WordOption } from '../words/Say.js'
import { word } from '../words/words.js'
import type { Word } from '../words/words.js'

interface Target {
  address: string
  text: string
  node: ComponentNode
}

function targetsFor(document: FormDocument): Target[] {
  const prefixes = new Map<string, string>()
  const targets = new Map<string, Target>()
  for (const { node, parentKey } of flatten(document.root)) {
    const prefix = parentKey ? (prefixes.get(parentKey) ?? '') : ''
    const address = prefix + dataKeyOf(node)
    if (node.schema) {
      const text = ownText(node, document)
      const held = targets.get(address)
      if (!held) targets.set(address, { address, node, text })
      else if (held.text !== text) held.text = ''
    }
    prefixes.set(node.key, isRowScope(node) ? address + '[].' : prefix)
  }
  return [...targets.values()]
}

export function ActionFields({
  action,
  document,
  kit,
  onChange,
}: {
  action: ActionRef
  document: FormDocument
  kit: Kit
  onChange: (next: ActionRef) => void
}): ReactNode {
  const params = action.params ?? {}
  const address = typeof params['address'] === 'string' ? params['address'] : ''
  const targets = useMemo(() => targetsFor(document), [document])
  const target = targets.find((entry) => entry.address === address.replace(/\[\d+\]/g, '[]'))
  const options = useMemo(() => (target ? optionsFor(target.node, kit) : []), [target, kit])
  const targetNoteId = useId()
  // A new target starts with no value (ACT-AUTH-09), which would lose this one.
  const targetLocked = useLocked(params['value'] ?? null, options) && action.name === 'setValue'
  const write = (values: Record<string, JsonValue | undefined>): void => {
    const next = { ...params }
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete next[key]
      else next[key] = value
    }
    onChange({ ...action, params: next })
  }
  const text = (name: string, label: string, optional = false): ReactNode => (
    <DraftValue
      label={label}
      value={typeof params[name] === 'string' ? params[name] : ''}
      kind="string"
      onChange={(value) => write({ [name]: optional && value === '' ? undefined : value })}
    />
  )
  if (action.type !== 'builtin') return null
  switch (action.name) {
    case 'setValue':
    case 'clearValue': {
      const indices = [...address.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1]))
      return (
        <>
          <label>
            Target field
            <select
              value={target?.address ?? address}
              disabled={targetLocked}
              aria-describedby={targetLocked ? targetNoteId : undefined}
              onChange={(e) =>
                write({
                  address: e.target.value.replaceAll('[]', '[0]'),
                  ...(action.name === 'setValue' ? { value: null } : {}),
                })
              }
            >
              <option value="">Choose a field…</option>
              {!target && address && <option value={address}>Unavailable field — {address}</option>}
              {targets.map((entry) => (
                <option key={entry.address} value={entry.address}>
                  {withText(entry.address, entry.text)}
                </option>
              ))}
            </select>
          </label>
          {targetLocked && (
            <p id={targetNoteId} className="fs-rules__note">
              Another target would clear the value, which is JSON, and editing that is turned off
              here.
            </p>
          )}
          {target &&
            indices.map((index, at) => (
              <DraftValue
                key={at}
                label={`Row number${indices.length > 1 ? ' (level ' + String(at + 1) + ')' : ''}`}
                kind="number"
                value={index + 1}
                min={1}
                max={999999999999999}
                integer
                onChange={(value) => {
                  if (typeof value !== 'number') return
                  let position = 0
                  write({
                    address: address.replace(/\[\d+\]/g, (part) =>
                      position++ === at ? `[${String(value - 1)}]` : part,
                    ),
                  })
                }}
              />
            ))}
          {indices.length > 0 && (
            <p className="fs-rules__note">
              Targets a specific row, counted from 1. The website that shows the form decides how to
              handle a row that does not exist.
            </p>
          )}
          {!targets.length && (
            <p className="fs-rules__note">Add a field to the form to choose a target.</p>
          )}
          {action.name === 'setValue' && target && (
            <ValueField
              key={address}
              value={params['value'] ?? null}
              kind={valueKind(target.node, kit)}
              options={options}
              onChange={(value) => write({ value })}
            />
          )}
        </>
      )
    }
    case 'focus': {
      const nodes = flatten(document.root).map(({ node }) => node)
      const defs = indexKit(kit)
      const key = typeof params['nodeKey'] === 'string' ? params['nodeKey'] : ''
      return (
        <label>
          Component to focus
          <select value={key} onChange={(e) => write({ nodeKey: e.target.value })}>
            <option value="">Choose a component…</option>
            {key && !nodes.some((node) => node.key === key) && (
              <option value={key}>Unavailable component — {key}</option>
            )}
            {nodes.map((node) => (
              <option key={node.key} value={node.key}>
                {withText(node.key, ownText(node, document))} ·{' '}
                {defs.get(node.type)?.label ?? node.type}
              </option>
            ))}
          </select>
        </label>
      )
    }
    case 'announce':
      return (
        <DraftValue
          label="Message"
          value={typeof params['message'] === 'string' ? params['message'] : ''}
          kind="string"
          language={document.defaultLanguage}
          onChange={(value) => write({ message: value })}
        />
      )
    case 'setContext':
      return (
        <>
          {text('path', 'Website value name')}
          <p className="fs-rules__note">
            The website that shows the form decides which names exist.
          </p>
          <ValueField value={params['value'] ?? null} onChange={(value) => write({ value })} />
        </>
      )
    case 'validate':
      return text('scope', 'Validation scope (optional)', true)
    case 'emit':
      return (
        <>
          {text('event', 'Event name')}
          <details>
            <summary>Event payload (optional)</summary>
            <ValueField
              label="Payload"
              value={params['payload'] ?? null}
              // Core sends a stored null: a cleared payload is no payload.
              onChange={(value) => write({ payload: value ?? undefined })}
            />
          </details>
        </>
      )
    case 'halt':
      return text('reason', 'Reason (optional)', true)
    default:
      return null
  }
}

function valueKind(node: ComponentNode, kit: Kit): string {
  const type = node.schema?.type ?? 'string'
  return type === 'string' && holdsLines(node, kit) ? 'multiline' : type
}

function holdsLines(node: ComponentNode, kit: Kit): boolean {
  const def = indexKit(kit).get(node.type)
  if (typeof def?.multiline !== 'string') return def?.multiline === true
  const held = node.props[def.multiline]
  if (!held) return def.defaultProps[def.multiline] === true
  // What a binding resolves to is unknown here, and one line could not hold every answer.
  return held.kind !== 'static' || held.value === true
}

function optionsFor(node: ComponentNode, kit: Kit): PropOption[] {
  const prop = node.props['options']
  const raw = prop
    ? prop.kind === 'static'
      ? prop.value
      : undefined
    : indexKit(kit).get(node.type)?.defaultProps['options']
  const options = Array.isArray(raw)
    ? raw.filter(
        (item): item is { label: string; value: JsonValue } =>
          isRecord(item) && typeof item['label'] === 'string' && Object.hasOwn(item, 'value'),
      )
    : []
  if (options.length || (prop && prop.kind !== 'static')) return options
  // Choices inside a repeater are answers to a row's questions, not values for the list.
  if (isRowScope(node)) return options
  return optionItemsOf(node).flatMap((child) => {
    const value = child.props['value']
    const label = child.props['label']
    return value?.kind === 'static'
      ? [
          {
            value: value.value,
            label:
              label?.kind === 'static' && typeof label.value === 'string'
                ? label.value
                : JSON.stringify(value.value),
          },
        ]
      : []
  })
}

const isJsonKind = (kind: string): boolean => ['object', 'array', 'file'].includes(kind)

/** A value the author could not enter again, so no control may clear or replace it. */
function useLocked(value: JsonValue, options: PropOption[]): boolean {
  const rawEditing = useContext(RawEditing)
  return !rawEditing && heldAsJson(value) && optionIndexOf(options, value) < 0
}

const optionIndexOf = (options: PropOption[], value: JsonValue): number =>
  options.findIndex((option) => JSON.stringify(option.value) === JSON.stringify(value))

/** The types an untyped value can take, with what each starts from. */
const VALUE_TYPES: Record<string, { label: Word; start: JsonValue }> = {
  string: { label: word('valueType.text'), start: '' },
  number: { label: word('valueType.number'), start: 0 },
  boolean: { label: word('valueType.yesNo'), start: false },
  array: { label: word('valueType.list'), start: [] },
  object: { label: word('valueType.group'), start: {} },
}

function ValueTypePicker({
  label,
  chosen,
  locked,
  onPick,
}: {
  label: string
  chosen: string
  locked: boolean
  onPick: (type: string) => void
}): ReactNode {
  const rawEditing = useContext(RawEditing)
  const offered = Object.entries(VALUE_TYPES).filter(
    ([type]) => rawEditing || locked || !isJsonKind(type),
  )
  return (
    <label>
      {label} type
      <select value={chosen} disabled={locked} onChange={(e) => onPick(e.target.value)}>
        {offered.map(([type, { label: name }]) => (
          <WordOption key={type} value={type} word={name} />
        ))}
      </select>
    </label>
  )
}

interface ValueProps {
  label: string
  value: JsonValue
  onChange: (value: JsonValue) => void
}

function OptionSelect({
  label,
  value,
  options,
  onChange,
}: ValueProps & { options: PropOption[] }): ReactNode {
  const optionIndex = optionIndexOf(options, value)
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value === null ? '' : optionIndex < 0 ? 'unknown' : String(optionIndex)}
        onChange={(e) =>
          onChange(e.target.value === '' ? null : options[Number(e.target.value)]!.value)
        }
      >
        <option value="">No value</option>
        {value !== null && optionIndex < 0 && (
          <option value="unknown" disabled>
            Current value: {JSON.stringify(value)}
          </option>
        )}
        {options.map((option, index) => (
          <option key={index} value={String(index)}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function BooleanValue({ label, value, onChange }: ValueProps): ReactNode {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value === null ? '' : typeof value === 'boolean' ? String(value) : 'unknown'}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.value === 'true')}
      >
        <option value="">No value</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
        {value !== null && typeof value !== 'boolean' && (
          <option value="unknown" disabled>
            Current value: {JSON.stringify(value)}
          </option>
        )}
      </select>
    </label>
  )
}

function ValueField({
  label = 'Value',
  kind,
  value,
  options = [],
  onChange,
}: {
  label?: string
  kind?: string
  value: JsonValue
  options?: PropOption[]
  onChange: (value: JsonValue) => void
}): ReactNode {
  const inferred = value === null ? 'string' : Array.isArray(value) ? 'array' : typeof value
  const [chosen, setChosen] = useState(inferred)
  const [seenType, setSeenType] = useState(inferred)
  if (value !== null && inferred !== seenType) {
    setSeenType(inferred)
    setChosen(inferred)
  }
  const type = kind ?? chosen
  const rawEditing = useContext(RawEditing)
  const locked = useLocked(value, options)
  return (
    <>
      {!kind && (
        <ValueTypePicker
          label={label}
          chosen={chosen}
          locked={locked}
          onPick={(type) => {
            setChosen(type)
            onChange(VALUE_TYPES[type]!.start)
          }}
        />
      )}
      {locked ? (
        <DraftValue label={label} value={value} kind="object" readOnly onChange={onChange} />
      ) : options.length > 0 ? (
        <OptionSelect label={label} value={value} options={options} onChange={onChange} />
      ) : type === 'boolean' ? (
        <BooleanValue label={label} value={value} onChange={onChange} />
      ) : isJsonKind(type) && !rawEditing ? (
        <p className="fs-rules__note">
          {value !== null && 'Current value: ' + JSON.stringify(value) + '. '}A list or object is
          entered as JSON, and editing that is turned off here.
        </p>
      ) : (
        <DraftValue label={label} value={value} kind={type} onChange={onChange} />
      )}
      {value !== null && !locked && (
        <button
          type="button"
          className="fs-action__clear"
          onClick={(event) => {
            const { previousElementSibling: field, parentElement: fields } = event.currentTarget
            focusAfter(
              () => onChange(null),
              () => [field, fields],
            )
          }}
        >
          Clear {label.toLowerCase()}
        </button>
      )}
    </>
  )
}

function DraftValue({
  label,
  value,
  kind,
  onChange,
  min,
  max,
  integer,
  readOnly,
  language,
}: {
  label: string
  value: JsonValue
  kind: string
  onChange: (value: JsonValue) => void
  min?: number
  max?: number
  integer?: boolean
  readOnly?: boolean
  /** The language the value is written in, for the form's own words. */
  language?: string
}): ReactNode {
  const id = useId()
  const json = isJsonKind(kind)
  const serialized = json
    ? JSON.stringify(value, null, 2)
    : value === null
      ? ''
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value)
  const commit = (draft: string, { badInput }: { badInput: boolean }): RenameResult => {
    if (badInput) return { ok: false, reason: 'Enter a valid number.' }
    try {
      let next: JsonValue
      if (json) {
        try {
          next = JSON.parse(draft) as JsonValue
        } catch {
          throw new Error(
            kind === 'array' ? 'Enter a valid JSON list.' : 'Enter a valid JSON object.',
          )
        }
      } else {
        next = kind === 'number' ? (draft === '' ? null : Number(draft)) : draft
      }
      if (kind === 'number') {
        if (typeof next === 'number' && min !== undefined && next < min)
          throw new Error('Enter a valid number of at least ' + String(min) + '.')
        if (typeof next === 'number' && max !== undefined && next > max)
          throw new Error('Enter a valid number of at most ' + String(max) + '.')
        if (
          (next !== null && (typeof next !== 'number' || !Number.isFinite(next))) ||
          (integer && (typeof next !== 'number' || !Number.isInteger(next)))
        )
          throw new Error(integer ? 'Enter a whole number.' : 'Enter a valid number.')
      }
      if (json && next !== null && (kind === 'array' ? !Array.isArray(next) : !isRecord(next)))
        throw new Error(kind === 'array' ? 'Enter a JSON list.' : 'Enter a JSON object.')
      onChange(next)
      return { ok: true }
    } catch (problem) {
      return {
        ok: false,
        reason: problem instanceof Error ? problem.message : 'Enter valid JSON.',
      }
    }
  }
  const shared = {
    id,
    value: serialized,
    // An `aria-label` is read in its element's own language, so a field with one is named by its label alone.
    ...(language === undefined
      ? { 'aria-label': label + (json ? ' (JSON)' : '') }
      : { lang: language }),
    keepRefused: true,
    readOnly,
    hintId: readOnly ? id + '-read-only' : undefined,
    onCommit: commit,
  }
  return (
    <>
      <label>
        {label}
        {json ? ' (JSON)' : ''}
        {json || kind === 'multiline' ? (
          <DraftInput {...shared} className={json ? 'fs-code__area' : undefined} rows={4} />
        ) : (
          <DraftInput
            {...shared}
            type={kind === 'number' ? 'number' : kind === 'date' ? 'date' : 'text'}
            min={min}
            max={max}
            step={integer ? 1 : 'any'}
          />
        )}
      </label>
      {readOnly && <ReadOnlyNote id={id + '-read-only'} what="JSON" />}
    </>
  )
}
