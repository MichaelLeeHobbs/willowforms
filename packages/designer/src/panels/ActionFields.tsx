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

import { focusAfter } from '../focus.js'
import { DraftInput } from './DraftInput.js'
import type { DraftResult } from './DraftInput.js'
import { ownText, withText } from './names.js'
import { heldAsJson, RawEditing, ReadOnlyNote } from './rawEditing.js'
import { Say, WordOption, useWording } from '../words/Say.js'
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
  const text = (name: string, label: Word, optional = false): ReactNode => (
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
            <Say word={word('targetField.label')} />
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
              <WordOption value="" word={word('targetField.none')} />
              {!target && address && (
                <WordOption
                  value={address}
                  word={word('targetField.unavailable', { field: address })}
                />
              )}
              {targets.map((entry) => (
                <option key={entry.address} value={entry.address}>
                  {withText(entry.address, entry.text)}
                </option>
              ))}
            </select>
          </label>
          {targetLocked && (
            <p id={targetNoteId} className="fs-rules__note">
              <Say word={word('targetField.locked')} />
            </p>
          )}
          {target &&
            indices.map((index, at) => (
              <DraftValue
                key={at}
                label={
                  indices.length > 1
                    ? word('targetField.rowAtLevel', { number: at + 1 })
                    : word('targetField.row')
                }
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
              <Say word={word('targetField.rowHint')} />
            </p>
          )}
          {!targets.length && (
            <p className="fs-rules__note">
              <Say word={word('targetField.noFields')} />
            </p>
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
          <Say word={word('targetComponent.label')} />
          <select value={key} onChange={(e) => write({ nodeKey: e.target.value })}>
            <WordOption value="" word={word('targetComponent.none')} />
            {key && !nodes.some((node) => node.key === key) && (
              <WordOption
                value={key}
                word={word('targetComponent.unavailable', { component: key })}
              />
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
          label={word('announcement.message')}
          value={typeof params['message'] === 'string' ? params['message'] : ''}
          kind="string"
          language={document.defaultLanguage}
          onChange={(value) => write({ message: value })}
        />
      )
    case 'setContext':
      return (
        <>
          {text('path', word('websiteValue.name'))}
          <p className="fs-rules__note">
            <Say word={word('websiteValue.hint')} />
          </p>
          <ValueField value={params['value'] ?? null} onChange={(value) => write({ value })} />
        </>
      )
    case 'validate':
      return text('scope', word('validation.scope'), true)
    case 'emit':
      return (
        <>
          {text('event', word('customEvent.name'))}
          <details>
            <summary>
              <Say word={word('customEvent.payloadHeading')} />
            </summary>
            <ValueField
              names={PAYLOAD}
              value={params['payload'] ?? null}
              // Core sends a stored null: a cleared payload is no payload.
              onChange={(value) => write({ payload: value ?? undefined })}
            />
          </details>
        </>
      )
    case 'halt':
      return text('reason', word('stop.reason'), true)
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

/** What the value editor calls the value it holds. */
interface ValueNames {
  value: Word
  type: Word
  clear: Word
}

const VALUE: ValueNames = {
  value: word('actionValue.value'),
  type: word('actionValue.valueType'),
  clear: word('actionValue.clearValue'),
}
const PAYLOAD: ValueNames = {
  value: word('actionValue.payload'),
  type: word('actionValue.payloadType'),
  clear: word('actionValue.clearPayload'),
}

function ValueTypePicker({
  label,
  chosen,
  locked,
  onPick,
}: {
  label: Word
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
      <Say word={label} />
      <select value={chosen} disabled={locked} onChange={(e) => onPick(e.target.value)}>
        {offered.map(([type, { label: name }]) => (
          <WordOption key={type} value={type} word={name} />
        ))}
      </select>
    </label>
  )
}

interface ValueProps {
  label: Word
  value: JsonValue
  onChange: (value: JsonValue) => void
}

function OptionSelect({
  label,
  value,
  options,
  onChange,
}: ValueProps & { options: PropOption[] }): ReactNode {
  const { say } = useWording()
  const optionIndex = optionIndexOf(options, value)
  return (
    <label>
      <Say word={label} />
      <select
        aria-label={say(label)}
        value={value === null ? '' : optionIndex < 0 ? 'unknown' : String(optionIndex)}
        onChange={(e) =>
          onChange(e.target.value === '' ? null : options[Number(e.target.value)]!.value)
        }
      >
        <WordOption value="" word={word('actionValue.none')} />
        {value !== null && optionIndex < 0 && (
          <WordOption
            value="unknown"
            disabled
            word={word('actionValue.current', { value: JSON.stringify(value) })}
          />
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
  const { say } = useWording()
  return (
    <label>
      <Say word={label} />
      <select
        aria-label={say(label)}
        value={value === null ? '' : typeof value === 'boolean' ? String(value) : 'unknown'}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.value === 'true')}
      >
        <WordOption value="" word={word('actionValue.none')} />
        <WordOption value="true" word={word('answer.yes')} />
        <WordOption value="false" word={word('answer.no')} />
        {value !== null && typeof value !== 'boolean' && (
          <WordOption
            value="unknown"
            disabled
            word={word('actionValue.current', { value: JSON.stringify(value) })}
          />
        )}
      </select>
    </label>
  )
}

function ValueField({
  names = VALUE,
  kind,
  value,
  options = [],
  onChange,
}: {
  names?: ValueNames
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
  const label = names.value
  const type = kind ?? chosen
  const rawEditing = useContext(RawEditing)
  const locked = useLocked(value, options)
  return (
    <>
      {!kind && (
        <ValueTypePicker
          label={names.type}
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
          <Say
            word={
              value === null
                ? word('actionValue.jsonOff')
                : word('actionValue.jsonOffWithValue', { value: JSON.stringify(value) })
            }
          />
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
          <Say word={names.clear} />
        </button>
      )}
    </>
  )
}

function notANumber(
  value: number,
  {
    min,
    max,
    integer,
  }: { min?: number | undefined; max?: number | undefined; integer?: boolean | undefined },
): Word | undefined {
  if (min !== undefined && value < min) return word('actionValue.tooSmall', { limit: min })
  if (max !== undefined && value > max) return word('actionValue.tooLarge', { limit: max })
  if (integer ? Number.isInteger(value) : Number.isFinite(value)) return undefined
  return word(integer ? 'actionValue.notWhole' : 'actionValue.notNumber')
}

function readJson(draft: string, isList: boolean): { value: JsonValue } | { reason: Word } {
  let value: JsonValue
  try {
    value = JSON.parse(draft) as JsonValue
  } catch {
    return { reason: word(isList ? 'actionValue.notJsonList' : 'actionValue.notJsonObject') }
  }
  return value === null || (isList ? Array.isArray(value) : isRecord(value))
    ? { value }
    : { reason: word(isList ? 'actionValue.notList' : 'actionValue.notObject') }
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
  label: Word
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
  const { attrs, say } = useWording()
  const id = useId()
  const json = isJsonKind(kind)
  const name = json ? word('actionValue.asJson', { value: label }) : label
  const serialized = json
    ? JSON.stringify(value, null, 2)
    : value === null
      ? ''
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value)
  const commit = (draft: string, { badInput }: { badInput: boolean }): DraftResult => {
    if (badInput) return { ok: false, reason: word('actionValue.notNumber') }
    if (json) {
      const read = readJson(draft, kind === 'array')
      if ('reason' in read) return { ok: false, reason: read.reason }
      onChange(read.value)
      return { ok: true }
    }
    if (kind !== 'number') {
      onChange(draft)
      return { ok: true }
    }
    if (draft === '') {
      if (integer) return { ok: false, reason: word('actionValue.notWhole') }
      onChange(null)
      return { ok: true }
    }
    const reason = notANumber(Number(draft), { min, max, integer })
    if (reason) return { ok: false, reason }
    onChange(Number(draft))
    return { ok: true }
  }
  // Text in the box is the author's, which the mark of a missing word would cover.
  const named =
    kind === 'number' || serialized === ''
      ? attrs({ 'aria-label': name })
      : { 'aria-label': say(name) }
  const shared = {
    id,
    value: serialized,
    // An `aria-label` is read in its element's own language, so a field with one is named by its label alone.
    ...(language === undefined ? named : { lang: language }),
    keepRefused: true,
    readOnly,
    hintId: readOnly ? id + '-read-only' : undefined,
    onCommit: commit,
  }
  return (
    <>
      <label>
        <Say word={name} />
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
