/**
 * Rows never mint keys: a row exists in the DOM, `FormData` and `FormErrors`,
 * never in the tree. See
 * [Rows never mint keys](https://github.com/MichaelLeeHobbs/willowforms/blob/main/docs/spec/03-components.md#rows-never-mint-keys).
 *
 * The coordinate grammar parses unambiguously only because `KEY_PATTERN`
 * excludes `.`, `[` and `]`.
 */

import { MAX_CONDITION_DEPTH } from './condition.js'
import { isRecord } from './guards.js'
import { keyProblem } from './keys.js'
import { problemsOf } from './problems.js'
import type { Problem } from './problems.js'
import { MAX_TREE_DEPTH, childNodesOf, dataKeyOf, isRowScope, rulesOf } from './nodes.js'
import type { ComponentNode, Condition, FormData, JsonValue } from './types.js'

/** `key` is the repeater's data key, not its node key: `applyChange` dereferences it as data. */
export interface RowFrame {
  key: string
  index: number
}

/** Outermost first. Empty means not in a row. */
export type RowPath = readonly RowFrame[]

export const NO_ROWS: RowPath = Object.freeze([])

export function pushRow(path: RowPath, frame: RowFrame): RowPath {
  return [...path, frame]
}

export function innermost(path: RowPath): RowFrame | undefined {
  return path[path.length - 1]
}

export function encodeRow(path: RowPath): string {
  return path.map((frame) => frame.key + '[' + String(frame.index) + ']').join('.')
}

export function addressOf(path: RowPath, key: string): string {
  const prefix = encodeRow(path)
  return prefix === '' ? key : prefix + '.' + key
}

const SEGMENT = /^([A-Za-z_][A-Za-z0-9_]*)\[(0|[1-9][0-9]{0,14})\]$/

/** Never on the evaluation path: a parser there sits in a security boundary. */
export function decodeRow(text: string): RowPath | undefined {
  if (text === '') return NO_ROWS

  const frames: RowFrame[] = []
  for (const part of text.split('.')) {
    const match = SEGMENT.exec(part)
    if (!match) return undefined

    const key = match[1]
    const index = match[2]
    if (key === undefined || index === undefined) return undefined
    if (keyProblem(key)) return undefined
    frames.push({ key, index: Number(index) })
  }
  return frames
}

export function rowsOf(value: JsonValue | undefined): JsonValue[] {
  return Array.isArray(value) ? value : []
}

export interface RowContext {
  path: RowPath
  values: FormData
}

export function rowContext(path: RowPath, value: JsonValue | undefined): RowContext {
  const values: FormData = isRecord(value) ? value : {}
  return { path, values }
}

// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.
export function expressionData(data: FormData, row: RowContext | undefined): FormData {
  return row ? { ...data, ...row.values } : data
}

export interface KeyScopes {
  form: string[]
  /** Absent: not inside a row. Empty: inside a row that holds no answers. */
  row?: string[]
}

function gatherFields(node: ComponentNode, fields: ComponentNode[], depth: number): void {
  if (!node || typeof node !== 'object' || depth > MAX_TREE_DEPTH) return
  if (node.schema) fields.push(node)
  if (isRowScope(node)) return
  for (const child of childNodesOf(node)) gatherFields(child, fields, depth + 1)
}

/** The fields a `form` ref can name: a repeater among them, but nothing inside one. */
export function formFieldsOf(root: ComponentNode): ComponentNode[] {
  const fields: ComponentNode[] = []
  gatherFields(root, fields, 0)
  return fields
}

/** The fields a `row` ref inside `repeater` can name, stopping at a nested one. */
export function rowFieldsOf(repeater: ComponentNode): ComponentNode[] {
  const fields: ComponentNode[] = []
  for (const child of childNodesOf(repeater)) gatherFields(child, fields, 1)
  return fields
}

function formKeysOf(root: ComponentNode): Set<string> {
  return new Set(formFieldsOf(root).map(dataKeyOf))
}

function rowKeysOf(repeater: ComponentNode): Set<string> {
  return new Set(rowFieldsOf(repeater).map(dataKeyOf))
}

/**
 * Keeps the panel from offering a scope that `validateDocument` reports as `row-scope`.
 *
 * Row keys stop at a nested repeater: its own data key is an answer in this row, but no ref
 * from here can name what is inside it.
 */
export function keyScopesFor(root: ComponentNode, nodeKey: string): KeyScopes {
  const form = [...formKeysOf(root)]
  let row: string[] | undefined

  let matched = false
  const visit = (
    node: ComponentNode,
    enclosing: ComponentNode | undefined,
    depth: number,
  ): void => {
    if (!node || typeof node !== 'object' || depth > MAX_TREE_DEPTH) return
    if (!matched && node.key === nodeKey) {
      matched = true
      if (enclosing) row = [...rowKeysOf(enclosing)]
    }
    const deeper = isRowScope(node) ? node : enclosing
    for (const child of childNodesOf(node)) visit(child, deeper, depth + 1)
  }
  visit(root, undefined, 0)

  return row === undefined ? { form } : { form, row }
}

export const ROW_PROBLEMS = {
  'rowProblem.tooDeep':
    '{component} holds a condition nested deeper than this library will walk, so its refs could not be checked. The renderer cannot read it either, which leaves the component hidden and never validated.',
  'rowProblem.testsOuterRow':
    '{component} tests {field}, which only an outer row holds. Nothing inside a nested row can read an outer row, so this reads nothing. Move the component into that row, or name an answer this row or the form holds.',
  'rowProblem.comparesOuterRow':
    '{component} compares with {field}, which only an outer row holds. Nothing inside a nested row can read an outer row, so this reads nothing. Move the component into that row, or name an answer this row or the form holds.',
  'rowProblem.testsRowAsForm':
    '{component} tests {field}, which only exists inside a row. Set the test to read this row, or it will read nothing and quietly hide the component.',
  'rowProblem.comparesRowAsForm':
    '{component} compares with {field}, which only exists inside this row. Set the comparison scope to row.',
  'rowProblem.testsNoRow':
    "{component} tests {field} as this row's answer, and it is not inside a repeater. That reads nothing, so the component is hidden and never validated.",
  'rowProblem.comparesNoRow':
    "{component} compares with {field} as this row's answer, but it is not inside a repeater.",
  'rowProblem.testsFormAsRow':
    "{component} tests {field} as this row's answer, and only the form has that answer. That reads nothing, so the component is hidden and never validated.",
  'rowProblem.comparesFormAsRow':
    "{component} compares with {field} as this row's answer, but only the form has that answer.",
} as const

const misread = /* @__PURE__ */ problemsOf(ROW_PROBLEMS)
type ReadingProblem = Exclude<keyof typeof ROW_PROBLEMS, 'rowProblem.tooDeep'>

/**
 * Total: `validateDocument` calls this on an unchecked document, so anything unreadable
 * contributes nothing.
 */
export function rowScopeProblems(root: ComponentNode): { key: string; problem: Problem }[] {
  const problems: { key: string; problem: Problem }[] = []

  const formKeys = formKeysOf(root)

  // A truncated walk is reported, never passed as clean.
  const tooDeep = new Set<string>()
  const refsOf = (
    node: ComponentNode,
    condition: Condition | undefined,
    wanted: 'row' | 'form',
  ): string[] => {
    const { refs, truncated } = refsAtScope(condition, wanted)
    if (truncated && !tooDeep.has(node.key)) {
      tooDeep.add(node.key)
      problems.push({
        key: node.key,
        problem: misread('rowProblem.tooDeep', { component: String(node.key) }),
      })
    }
    return refs
  }

  const visit = (node: ComponentNode, rows: readonly Set<string>[], depth = 0): void => {
    if (!node || typeof node !== 'object' || depth > MAX_TREE_DEPTH) return
    const enclosing = rows[rows.length - 1]

    const onlyInOuterRow = (dataKey: string): boolean =>
      !formKeys.has(dataKey) && !enclosing?.has(dataKey) && rows.some((row) => row.has(dataKey))

    const report = (reason: ReadingProblem, field: string): void => {
      const values = { component: String(node.key), field: String(field) }
      problems.push({ key: node.key, problem: misread(reason, values) })
    }

    if (enclosing) {
      const props = isRecord(node.props) ? Object.values(node.props) : []

      const guards = rulesOf(node).map((rule) => rule?.when)

      for (const value of [node.renderWhen, ...props, ...guards]) {
        if (!value || typeof value !== 'object' || value.kind !== 'condition') continue
        for (const ref of refsOf(node, value.condition, 'form')) {
          if (enclosing.has(ref) && !formKeys.has(ref)) {
            report('rowProblem.testsRowAsForm', ref)
          } else if (onlyInOuterRow(ref)) {
            report('rowProblem.testsOuterRow', ref)
          }
        }
      }

      for (const rule of rulesOf(node)) {
        if (!rule || typeof rule !== 'object') continue
        if ((rule.key !== 'matches' && rule.key !== 'after') || typeof rule.field !== 'string') {
          continue
        }
        if (rule.scope !== 'row' && enclosing.has(rule.field) && !formKeys.has(rule.field)) {
          report('rowProblem.comparesRowAsForm', rule.field)
        } else if (onlyInOuterRow(rule.field)) {
          // Both scopes end here, so the row-scope branch below leaves this out.
          report('rowProblem.comparesOuterRow', rule.field)
        }
      }
    }

    if (!enclosing) {
      const props = isRecord(node.props) ? Object.values(node.props) : []
      const guards = rulesOf(node).map((rule) => rule?.when)

      for (const value of [node.renderWhen, ...props, ...guards]) {
        if (!value || typeof value !== 'object' || value.kind !== 'condition') continue
        for (const ref of refsOf(node, value.condition, 'row')) {
          report('rowProblem.testsNoRow', ref)
        }
      }

      for (const rule of rulesOf(node)) {
        if (!rule || typeof rule !== 'object') continue
        if ((rule.key === 'matches' || rule.key === 'after') && rule.scope === 'row') {
          report('rowProblem.comparesNoRow', rule.field)
        }
      }
    }

    if (enclosing) {
      const props = isRecord(node.props) ? Object.values(node.props) : []
      const guards = rulesOf(node).map((rule) => rule?.when)

      for (const value of [node.renderWhen, ...props, ...guards]) {
        if (!value || typeof value !== 'object' || value.kind !== 'condition') continue
        for (const ref of refsOf(node, value.condition, 'row')) {
          if (!enclosing.has(ref) && formKeys.has(ref)) {
            report('rowProblem.testsFormAsRow', ref)
          } else if (onlyInOuterRow(ref)) {
            report('rowProblem.testsOuterRow', ref)
          }
        }
      }

      for (const rule of rulesOf(node)) {
        if (!rule || typeof rule !== 'object') continue
        if (
          (rule.key === 'matches' || rule.key === 'after') &&
          rule.scope === 'row' &&
          typeof rule.field === 'string' &&
          !enclosing.has(rule.field) &&
          formKeys.has(rule.field)
        ) {
          report('rowProblem.comparesFormAsRow', rule.field)
        }
      }
    }

    const inner = isRowScope(node) ? [...rows, rowKeysOf(node)] : rows
    for (const child of childNodesOf(node)) visit(child, inner, depth + 1)
  }
  visit(root, [])

  return problems
}

function refsAtScope(
  condition: Condition | undefined,
  wanted: 'row' | 'form',
): { refs: string[]; truncated: boolean } {
  const refs: string[] = []
  let truncated = false

  const operand = (value: unknown): void => {
    if (!value || typeof value !== 'object') return
    const shape = value as { kind?: unknown; dataKey?: unknown; scope?: unknown }
    if (shape.kind !== 'ref' || typeof shape.dataKey !== 'string') return
    const scope = shape.scope === 'row' ? 'row' : 'form'
    if (scope === wanted) refs.push(shape.dataKey)
  }

  const visit = (inner: Condition | undefined, depth: number): void => {
    if (!inner || typeof inner !== 'object') return
    if (depth > MAX_CONDITION_DEPTH) {
      truncated = true
      return
    }
    const shape = inner as Partial<Record<string, unknown>>
    operand(shape['left'])
    operand(shape['right'])
    operand(shape['value'])
    if (Array.isArray(shape['conditions'])) {
      for (const nested of shape['conditions'] as Condition[]) visit(nested, depth + 1)
    }
    visit(shape['condition'] as Condition | undefined, depth + 1)
  }

  visit(condition, 0)
  return { refs, truncated }
}

export interface ParsedAddress {
  path: RowPath
  key: string
}

/** Never on the evaluation path, for the reason `decodeRow` gives. */
export function decodeAddress(address: string): ParsedAddress | undefined {
  const at = address.lastIndexOf('.')
  // `decodeRow('')` is the form's own scope, which the encoder writes with no dot.
  if (at === 0) return undefined
  if (at === -1) return keyProblem(address) ? undefined : { path: NO_ROWS, key: address }

  const key = address.slice(at + 1)
  if (keyProblem(key)) return undefined

  const path = decodeRow(address.slice(0, at))
  return path ? { path, key } : undefined
}

/**
 * The writer a host uses in `onChange`. Immutable: rows the write did not touch keep their
 * identity. A write that cannot be placed returns the input unchanged, which keeps a
 * hostile index from minting a sparse array.
 */
export function applyChange(data: FormData, address: string, value: JsonValue): FormData {
  // Refuses reserved and malformed names, which `place` writes unchecked.
  const parsed = decodeAddress(address)
  if (!parsed) return data

  const place = (holder: FormData, depth: number): FormData | undefined => {
    const frame = parsed.path[depth]
    if (!frame) return { ...holder, [parsed.key]: value }

    const list = holder[frame.key]
    if (!Array.isArray(list)) return undefined

    const row = list[frame.index]
    if (!isRecord(row)) {
      return undefined
    }

    const nextRow = place(row, depth + 1)
    if (!nextRow) return undefined

    const rows = [...list]
    rows[frame.index] = nextRow
    return { ...holder, [frame.key]: rows }
  }

  return place(data, 0) ?? data
}
