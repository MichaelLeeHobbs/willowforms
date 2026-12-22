import { MAX_CONDITION_DEPTH, same } from './condition.js'
import { BUILTIN_ACTION_NAMES } from './actions.js'
import { isRecord } from './guards.js'
import { MAX_KEY_LENGTH, keyProblem, whyKeyRefused } from './keys.js'
import { languageTag } from './language.js'
import { MAX_TREE_DEPTH, childNodesOf, dataKeyOf, isRowScope } from './nodes.js'
import { problemText, problemsOf } from './problems.js'
import type { Place, Problem } from './problems.js'
import { rowScopeProblems } from './rows.js'
import type {
  ActionRef,
  CodeAction,
  ComponentNode,
  Condition,
  Device,
  EventName,
  FieldSchema,
  JsonValue,
  Language,
  Operand,
  PropValue,
  ValidationRule,
} from './types.js'

/** Depth-first, parents before children. */
export function walk(
  node: ComponentNode,
  fn: (node: ComponentNode, parent?: ComponentNode) => void,
): void {
  const visit = (n: ComponentNode, parent: ComponentNode | undefined, depth: number): void => {
    if (!n || typeof n !== 'object' || depth > MAX_TREE_DEPTH) return
    fn(n, parent)
    for (const child of childNodesOf(n)) visit(child, n, depth + 1)
  }
  visit(node, undefined, 0)
}

export function findNode(root: ComponentNode, key: string, depth = 0): ComponentNode | undefined {
  if (!root || typeof root !== 'object' || depth > MAX_TREE_DEPTH) return undefined
  if (root.key === key) return root
  for (const child of childNodesOf(root)) {
    const hit = findNode(child, key, depth + 1)
    if (hit) return hit
  }
  return undefined
}

export function findParent(root: ComponentNode, key: string, depth = 0): ComponentNode | undefined {
  // One level short of `findNode`, since what this finds is a child.
  if (!root || typeof root !== 'object' || depth >= MAX_TREE_DEPTH) return undefined
  for (const child of childNodesOf(root)) {
    if (child.key === key) return root
    const hit = findParent(child, key, depth + 1)
    if (hit) return hit
  }
  return undefined
}

/** Root to target, inclusive. Empty if not found. */
export function pathTo(root: ComponentNode, key: string): string[] {
  const search = (n: ComponentNode, trail: string[], depth: number): string[] | undefined => {
    if (!n || typeof n !== 'object' || depth > MAX_TREE_DEPTH) return undefined
    const next = [...trail, n.key]
    if (n.key === key) return next
    for (const child of childNodesOf(n)) {
      const hit = search(child, next, depth + 1)
      if (hit) return hit
    }
    return undefined
  }
  return search(root, [], 0) ?? []
}

/** Whether a subtree placed at `depth` goes past the depth every walker stops at. */
function passesBound(node: ComponentNode, depth: number): boolean {
  return depth > MAX_TREE_DEPTH || childNodesOf(node).some((child) => passesBound(child, depth + 1))
}

export interface FlatNode {
  node: ComponentNode
  parentKey: string | undefined
  index: number
  depth: number
}

/** Parents before children. Not through `walk`, which passes neither index nor depth. */
export function flatten(root: ComponentNode): FlatNode[] {
  const out: FlatNode[] = []
  const visit = (
    node: ComponentNode,
    parentKey: string | undefined,
    index: number,
    depth: number,
  ): void => {
    // Total and bounded, like `walk`: a host's tree may be unvalidated.
    if (!node || typeof node !== 'object' || depth > MAX_TREE_DEPTH) return
    out.push({ node, parentKey, index, depth })
    childNodesOf(node).forEach((child, i) => visit(child, node.key, i, depth + 1))
  }
  visit(root, undefined, 0, 0)
  return out
}

export function collectKeys(root: ComponentNode): string[] {
  const keys: string[] = []
  walk(root, (n) => keys.push(n.key))
  return keys
}

export function generateKey(root: ComponentNode, type: string): string {
  const camel = type.charAt(0).toLowerCase() + type.slice(1)

  /*
   * Held to the key grammar `validateDocument` applies, since a kit may name a
   * type `Date-Picker` or `2FA`. Stripped rather than refused, so adding the
   * component never fails.
   */
  const cleaned = camel.replace(/[^A-Za-z0-9_]/g, '')
  const base = keyProblem(cleaned) ? 'field' : cleaned

  return freeKey(takenKeys(root), base)
}

/*
 * Every key, past `MAX_TREE_DEPTH` too: a move can bring a buried node up beside a new one. The set
 * of nodes grows as it is walked, so a tree that contains itself still ends.
 */
function takenKeys(root: ComponentNode): Set<string> {
  const nodes = new Set<ComponentNode>(isRecord(root) ? [root] : [])
  for (const node of nodes) {
    for (const child of childNodesOf(node)) nodes.add(child)
  }
  return new Set([...nodes].map((node) => node.key))
}

function freeKey(taken: Set<string>, base: string): string {
  if (!taken.has(base)) return base
  return numberedKey(taken, base, 2n)
}

/**
 * Held to `MAX_KEY_LENGTH` so `validateDocument` accepts it. When the digits do
 * not fit, the base is shortened: the digits are what make the key unique.
 *
 * `bigint`, because a key may end in more digits than a number counts exactly.
 */
function numberedKey(taken: Set<string>, base: string, from: bigint): string {
  const mint = (n: bigint): string => {
    const digits = String(n)
    return base.slice(0, MAX_KEY_LENGTH - digits.length) + digits
  }

  // A key cannot be digits alone, so digits that fill the whole length start again from 2.
  const fits = (n: bigint): boolean => String(n).length < MAX_KEY_LENGTH

  let n = fits(from) ? from : 2n
  while (taken.has(mint(n))) n = fits(n + 1n) ? n + 1n : 2n
  return mint(n)
}

function baseOf(key: string): string {
  return key.replace(/\d+$/, '') || key
}

function copyKey(taken: Set<string>, key: string): string {
  const base = baseOf(key)
  const digits = /(\d+)$/.exec(key)?.[1]
  const from = digits === undefined ? 2n : BigInt(digits) + 1n

  if (base === key && !taken.has(base)) return base

  return numberedKey(taken, base, from)
}

const SIDES = ['left', 'right', 'value'] as const

/**
 * Total: anything unreadable is returned as it stands. Only literals inside a comparison
 * that reads the context are rewritten: there a literal naming a key means that node
 * (`context.step == 'panel'`), elsewhere it is an answer's value (`chosen == 'panel'`). A
 * `ref` names a data key, which a copy shares.
 */
export function repointBinding(value: PropValue, from: string, to: string): PropValue {
  if (value.kind !== 'condition') return value

  const inCondition = (condition: Condition, depth = 0): Condition => {
    if (!condition || typeof condition !== 'object') return condition
    // The evaluator never reads past this depth, so leaving it as is changes nothing.
    if (depth > MAX_CONDITION_DEPTH) return condition

    const operand = (side: Operand | undefined): Operand | undefined =>
      side?.kind === 'literal' && side.value === from ? { kind: 'literal', value: to } : side

    const shape = condition as unknown as Record<string, unknown>
    const next: Record<string, unknown> = { ...shape }

    const readsContext = SIDES.some(
      (name) => (shape[name] as Operand | undefined)?.kind === 'context',
    )

    if (readsContext) {
      for (const name of SIDES) {
        if (shape[name] !== undefined) next[name] = operand(shape[name] as Operand)
      }
      if (Array.isArray(shape['options'])) {
        next['options'] = (shape['options'] as unknown[]).map((option) =>
          option === from ? to : option,
        )
      }
    }

    if (Array.isArray(shape['conditions'])) {
      next['conditions'] = (shape['conditions'] as Condition[]).map((each) =>
        inCondition(each, depth + 1),
      )
    }
    if (shape['condition'] !== undefined) {
      next['condition'] = inCondition(shape['condition'] as Condition, depth + 1)
    }

    return next as unknown as Condition
  }

  return { kind: 'condition', condition: inCondition(value.condition) }
}

function repointDataKey(
  value: PropValue,
  from: string,
  to: string,
  scope?: 'form' | 'row',
): PropValue {
  if (!value || typeof value !== 'object' || value.kind !== 'condition') return value

  const inCondition = (condition: Condition, depth = 0): Condition => {
    if (!condition || typeof condition !== 'object') return condition
    if (depth > MAX_CONDITION_DEPTH) return condition

    const operand = (side: Operand | undefined): Operand | undefined =>
      side?.kind === 'ref' &&
      side.dataKey === from &&
      (scope === undefined || (side.scope ?? 'form') === scope)
        ? { ...side, dataKey: to }
        : side

    const shape = condition as unknown as Record<string, unknown>
    const next: Record<string, unknown> = { ...shape }

    // Every side, with no `readsContext` test: unlike a literal, a ref always names a data key.
    for (const name of SIDES) {
      if (shape[name] !== undefined) next[name] = operand(shape[name] as Operand)
    }

    if (Array.isArray(shape['conditions'])) {
      next['conditions'] = (shape['conditions'] as Condition[]).map((each) =>
        inCondition(each, depth + 1),
      )
    }
    if (shape['condition'] !== undefined) {
      next['condition'] = inCondition(shape['condition'] as Condition, depth + 1)
    }

    return next as unknown as Condition
  }

  return { ...value, condition: inCondition(value.condition) }
}

/**
 * Keys of the nodes that answer under one data key. Two fields behind opposite `renderWhen`
 * guards may write one answer: while another in the same row scope still writes the name,
 * every ref to it still resolves, and a rename must leave them.
 */
function writersOf(root: ComponentNode, dataKey: string): string[] {
  const keys: string[] = []
  walk(root, (node) => {
    if (node.schema && dataKeyOf(node) === dataKey) keys.push(node.key)
  })
  return keys
}

/** Children first. A node `update` returns as it came keeps its identity, unless a child changed. */
function mapNodes(
  node: ComponentNode,
  update: (node: ComponentNode) => ComponentNode,
  depth = 0,
): ComponentNode {
  if (!isRecord(node) || depth > MAX_TREE_DEPTH) return node
  if (!Array.isArray(node.children)) return update(node)

  const before = node.children
  const children = before.map((child) => mapNodes(child, update, depth + 1))
  return update(children.some((child, i) => child !== before[i]) ? { ...node, children } : node)
}

/** The repeater whose rows each component answers in, by key; undefined for the form's own. */
function rowOwners(root: ComponentNode): Map<string, string | undefined> {
  const owners = new Map<string, string | undefined>()
  walk(root, (node, parent) => {
    owners.set(node.key, parent && (isRowScope(parent) ? parent.key : owners.get(parent.key)))
  })
  return owners
}

function repointNodeData(
  node: ComponentNode,
  from: string,
  to: string,
  scope: 'form' | 'row',
): ComponentNode {
  const binding = (value: PropValue): PropValue => repointDataKey(value, from, to, scope)
  const next = {
    ...node,
    ...(isRecord(node.props)
      ? {
          props: Object.fromEntries(
            Object.entries(node.props).map(([name, value]) => [name, binding(value)]),
          ),
        }
      : {}),
    ...(node.renderWhen ? { renderWhen: binding(node.renderWhen) } : {}),
    ...(Array.isArray(node.schema?.validations)
      ? {
          schema: {
            ...node.schema,
            // An entry that is not a rule object is kept: validation fails every answer under
            // it, so dropping it would loosen the form.
            validations: node.schema.validations.map((rule) =>
              isRecord(rule)
                ? {
                    ...rule,
                    ...((rule.key === 'matches' || rule.key === 'after') &&
                    rule.field === from &&
                    (rule.scope ?? 'form') === scope
                      ? { field: to }
                      : {}),
                    ...(rule.when ? { when: binding(rule.when) } : {}),
                  }
                : rule,
            ),
          },
        }
      : {}),
  }
  return (['props', 'renderWhen', 'schema'] as const).every((name) =>
    same(node[name] as JsonValue | undefined, next[name] as JsonValue | undefined),
  )
    ? node
    : next
}

/**
 * Moves the references to the answer `writer` holds, in the scope that holds it. Form references
 * can occur in any row; row references belong to one repeater.
 */
function repointAnswer(root: ComponentNode, writer: ComponentNode, to: string): ComponentNode {
  if (!writer.schema) return root

  const from = dataKeyOf(writer)
  const owners = rowOwners(root)
  const owner = owners.get(writer.key)
  const stillWritten = writersOf(root, from).some(
    (key) => key !== writer.key && owners.get(key) === owner,
  )
  if (stillWritten) return root

  return mapNodes(root, (node) => {
    if (owner === undefined) return repointNodeData(node, from, to, 'form')
    return owners.get(node.key) === owner ? repointNodeData(node, from, to, 'row') : node
  })
}

export type RenameNodeResult = { ok: true; root: ComponentNode } | { ok: false; reason: string }

export const RENAME_PROBLEMS = {
  'renameProblem.gone': 'There is no component keyed {component} any more.',
  'renameProblem.taken': '{key} is already used by another component.',
} as const

const notRenamed = /* @__PURE__ */ problemsOf(RENAME_PROBLEMS)

export function whyKeyNotRenamed(
  root: ComponentNode,
  key: string,
  nextKey: string,
): Problem | undefined {
  if (nextKey === key) return undefined
  const problem = whyKeyRefused(nextKey)
  if (problem) return problem
  if (findNode(root, nextKey)) return notRenamed('renameProblem.taken', { key: nextKey })
  return findNode(root, key) ? undefined : notRenamed('renameProblem.gone', { component: key })
}

export function whyDataKeyNotSet(
  root: ComponentNode,
  key: string,
  dataKey: string,
): Problem | undefined {
  if (!findNode(root, key)) return notRenamed('renameProblem.gone', { component: key })
  return dataKey === key ? undefined : whyKeyRefused(dataKey)
}

/**
 * While the component answers under its key, the conditions, rule guards and field comparisons that
 * read that answer follow it, unless another component in the same scope still writes the old name.
 * Expressions and action parameters are never rewritten.
 */
export function renameNode(root: ComponentNode, key: string, nextKey: string): RenameNodeResult {
  const problem = whyKeyNotRenamed(root, key, nextKey)
  if (problem) return { ok: false, reason: problemText(problem) }
  const node = findNode(root, key)
  if (nextKey === key || !node) return { ok: true, root }

  const repointed = node.dataKey === undefined ? repointAnswer(root, node, nextKey) : root
  return {
    ok: true,
    root: updateNode(repointed, key, (found) => ({
      ...found,
      key: nextKey,
      ...(found.renderWhen ? { renderWhen: repointBinding(found.renderWhen, key, nextKey) } : {}),
    })),
  }
}

/**
 * Names the answer a component writes, moving the references to it as `renameNode` does. The
 * component's own key removes the `dataKey` instead of storing a copy of the key.
 */
export function setNodeDataKey(
  root: ComponentNode,
  key: string,
  dataKey: string,
): RenameNodeResult {
  const problem = whyDataKeyNotSet(root, key, dataKey)
  if (problem) return { ok: false, reason: problemText(problem) }

  const node = findNode(root, key)
  const stored = dataKey === key ? undefined : dataKey
  if (!node || node.dataKey === stored) return { ok: true, root }

  return {
    ok: true,
    root: updateNode(repointAnswer(root, node, dataKey), key, (found) => {
      if (stored !== undefined) return { ...found, dataKey: stored }
      const { dataKey: _dropped, ...rest } = found
      return rest
    }),
  }
}

/** Removes every reference to a code action that `actions` does not hold. */
export function pruneActionRefs(
  root: ComponentNode,
  actions: Readonly<Record<string, CodeAction>>,
): ComponentNode {
  const dangling = (ref: ActionRef): boolean =>
    isRecord(ref) && ref.type === 'code' && !Object.hasOwn(actions, ref.name)

  return mapNodes(root, (node) => {
    if (!isRecord(node.events)) return node

    const entries = Object.entries(node.events)
    const holdsDangling = (refs: unknown): refs is ActionRef[] =>
      Array.isArray(refs) && refs.some(dangling)
    if (!entries.some(([, refs]) => holdsDangling(refs))) return node

    const kept = entries.flatMap(([event, refs]) => {
      if (!holdsDangling(refs)) return [[event, refs] as const]
      const left = refs.filter((ref) => !dangling(ref))
      return left.length > 0 ? [[event, left] as const] : []
    })
    if (kept.length > 0) return { ...node, events: Object.fromEntries(kept) }
    const { events: _dropped, ...rest } = node
    return rest
  })
}

/**
 * Returns the re-keyed copy of the subtree at `key`, inserted nowhere. Nothing for a subtree that
 * goes past `MAX_TREE_DEPTH`, since `insertNode` would refuse the copy beside it.
 */
export function duplicateNode(root: ComponentNode, key: string): ComponentNode | undefined {
  const source = findNode(root, key)
  if (!source || passesBound(source, pathTo(root, key).length - 1)) return undefined

  const taken = takenKeys(root)

  const copy = (node: ComponentNode): ComponentNode => {
    const nextKey = copyKey(taken, node.key)
    taken.add(nextKey)

    const next: ComponentNode = { ...node, key: nextKey, props: { ...node.props } }

    if (node.renderWhen) next.renderWhen = repointBinding(node.renderWhen, node.key, nextKey)

    if (node.schema) {
      next.schema = Array.isArray(node.schema.validations)
        ? { ...node.schema, validations: [...node.schema.validations] }
        : { ...node.schema }
    }
    if (node.css) next.css = { ...node.css }
    if (node.events) {
      next.events = Object.fromEntries(
        Object.entries(node.events).map(([event, actions]) => [
          event,
          Array.isArray(actions) ? [...actions] : actions,
        ]),
      )
    }

    if (Array.isArray(node.children)) next.children = childNodesOf(node).map(copy)
    else if (node.children !== undefined) next.children = node.children
    return next
  }

  return copy(source)
}

export function updateNode(
  root: ComponentNode,
  key: string,
  update: (node: ComponentNode) => ComponentNode,
  depth = 0,
): ComponentNode {
  // Total and bounded, like `walk`: a host's tree may be unvalidated.
  if (!root || typeof root !== 'object' || depth > MAX_TREE_DEPTH) return root
  if (root.key === key) return update(root)
  if (!Array.isArray(root.children)) return root

  let found = false
  let changed = false
  const children = childNodesOf(root).map((child) => {
    if (found) return child
    if (findNode(child, key, depth + 1)) found = true
    const next = updateNode(child, key, update, depth + 1)
    if (next !== child) changed = true
    return next
  })

  return changed ? { ...root, children } : root
}

/** `splice` reads NaN as 0, so a non-finite index would prepend. It appends instead. */
function slotAt(index: number | undefined, length: number): number {
  const at = Number.isFinite(index) ? (index as number) : length
  return Math.max(0, Math.min(at, length))
}

/**
 * Appends when `index` is omitted. Returns the tree unchanged if the result would nest deeper than
 * `MAX_TREE_DEPTH`, which `validateDocument` refuses.
 */
export function insertNode(
  root: ComponentNode,
  parentKey: string,
  node: ComponentNode,
  index?: number,
): ComponentNode {
  if (passesBound(node, pathTo(root, parentKey).length)) return root

  return updateNode(root, parentKey, (parent) => {
    /*
     * A leaf (no `children` array) is never given children: no renderer draws
     * them, but `validateForm` and `toJsonSchema` still walk them.
     */
    if (!Array.isArray(parent.children)) return parent

    const children = [...parent.children]
    children.splice(slotAt(index, children.length), 0, node)
    return { ...parent, children }
  })
}

/** Removing the root is a no-op. */
export function removeNode(root: ComponentNode, key: string, depth = 0): ComponentNode {
  // Bounded one level short of `updateNode`, since what this changes is a child.
  if (!root || typeof root !== 'object' || depth >= MAX_TREE_DEPTH) return root
  if (root.key === key) return root
  if (!Array.isArray(root.children)) return root

  // The first match only, like every lookup.
  let changed = false
  const children: ComponentNode[] = []

  for (const child of childNodesOf(root)) {
    if (!changed && child.key === key) {
      changed = true
      continue
    }
    if (changed) {
      children.push(child)
      continue
    }
    const next = removeNode(child, key, depth + 1)
    if (next !== child) changed = true
    children.push(next)
  }

  // A remove that finds nothing returns `root` itself, so undo does not record it.
  return changed ? { ...root, children } : root
}

/**
 * Returns the tree unchanged if the move is illegal, such as an unknown key, the root, a node into
 * itself, or a result nested deeper than `MAX_TREE_DEPTH`, and if the node already sits in that
 * place.
 */
export function moveNode(
  root: ComponentNode,
  key: string,
  newParentKey: string,
  index?: number,
): ComponentNode {
  if (key === root.key) return root
  const node = findNode(root, key)
  if (!node) return root

  const parent = findNode(root, newParentKey)
  if (!parent) return root

  if (!Array.isArray(parent.children)) return root

  if (pathTo(node, newParentKey).length > 0) return root

  const siblings = childNodesOf(parent)
  const held = siblings.indexOf(node)
  if (held !== -1 && held === slotAt(index, siblings.length - 1)) return root

  // Asked here too: `insertNode` would refuse after the node had already been removed.
  if (passesBound(node, pathTo(root, newParentKey).length)) return root
  return insertNode(removeNode(root, key), newParentKey, node, index)
}

export interface StructuralError {
  /**
   * `unsupported` is a name this version does not define, in a list that grows without a new
   * document `version`: most likely a newer WillowForms wrote the document. Where one is reported,
   * the other errors may only follow from it.
   */
  code:
    | 'duplicate-key'
    | 'unknown-action'
    | 'empty-key'
    | 'empty-data-key'
    | 'invalid-key'
    | 'invalid-data-key'
    | 'row-scope'
    | 'unknown-language'
    | 'malformed'
    | 'unsupported'
  message: string
  key?: string
}

const BINDING_KIND_LIST = [
  'static',
  'computed',
  'i18n',
  'condition',
] as const satisfies readonly PropValue['kind'][]

// `RULE_KEY_LIST` is not read from `DEFAULT_MESSAGES`: `validation.ts` imports this file, so
// that is a cycle.
const RULE_KEY_LIST = [
  'required',
  'minLength',
  'maxLength',
  'minItems',
  'maxItems',
  'min',
  'max',
  'matches',
  'after',
  'pattern',
  'email',
  'url',
  'uuid',
  'custom',
] as const satisfies readonly ValidationRule['key'][]

type Covers<Union extends string, Listed extends string> = [Exclude<Union, Listed>] extends [never]
  ? true
  : ['missing from the list:', Exclude<Union, Listed>]

const BINDING_KINDS_COVER_THE_UNION: Covers<PropValue['kind'], (typeof BINDING_KIND_LIST)[number]> =
  true

const RULE_KEYS_COVER_THE_UNION: Covers<ValidationRule['key'], (typeof RULE_KEY_LIST)[number]> =
  true

// Read once each, so the assertions above are not dead code to the linter.
void BINDING_KINDS_COVER_THE_UNION
void RULE_KEYS_COVER_THE_UNION

const BINDING_KINDS: ReadonlySet<string> = new Set(BINDING_KIND_LIST)
const RULE_KEYS: ReadonlySet<string> = new Set(RULE_KEY_LIST)

const FIELD_TYPE_LIST = [
  'string',
  'number',
  'boolean',
  'date',
  'array',
  'object',
  'file',
] as const satisfies readonly FieldSchema['type'][]

const DEVICE_LIST = ['any', 'desktop', 'tablet', 'mobile'] as const satisfies readonly Device[]

const EVENT_NAME_LIST = [
  'onChange',
  'onClick',
  'onBlur',
  'onFocus',
  'onMount',
  'onUnmount',
] as const satisfies readonly EventName[]

const CONDITION_OP_LIST = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'empty',
  'notEmpty',
  'truthy',
  'falsy',
  'in',
  'notIn',
  'and',
  'or',
  'not',
] as const satisfies readonly Condition['op'][]

const OPERAND_KIND_LIST = [
  'literal',
  'ref',
  'context',
] as const satisfies readonly Operand['kind'][]

const ACTION_REF_TYPE_LIST = ['code', 'builtin'] as const satisfies readonly ActionRef['type'][]

const BIDI_LIST = ['ltr', 'rtl'] as const satisfies readonly Language['bidi'][]

type RefScope = NonNullable<Extract<Operand, { kind: 'ref' }>['scope']>

const ROW_SCOPE_LIST = ['form', 'row'] as const satisfies readonly RefScope[]

const FIELD_TYPES_COVER_THE_UNION: Covers<FieldSchema['type'], (typeof FIELD_TYPE_LIST)[number]> =
  true
const DEVICES_COVER_THE_UNION: Covers<Device, (typeof DEVICE_LIST)[number]> = true
const EVENTS_COVER_THE_UNION: Covers<EventName, (typeof EVENT_NAME_LIST)[number]> = true
const OPS_COVER_THE_UNION: Covers<Condition['op'], (typeof CONDITION_OP_LIST)[number]> = true
const OPERANDS_COVER_THE_UNION: Covers<Operand['kind'], (typeof OPERAND_KIND_LIST)[number]> = true
const ACTION_TYPES_COVER_THE_UNION: Covers<
  ActionRef['type'],
  (typeof ACTION_REF_TYPE_LIST)[number]
> = true
const BIDI_COVERS_THE_UNION: Covers<Language['bidi'], (typeof BIDI_LIST)[number]> = true
const ROW_SCOPES_COVER_THE_UNION: Covers<RefScope, (typeof ROW_SCOPE_LIST)[number]> = true

void FIELD_TYPES_COVER_THE_UNION
void DEVICES_COVER_THE_UNION
void EVENTS_COVER_THE_UNION
void OPS_COVER_THE_UNION
void OPERANDS_COVER_THE_UNION
void ACTION_TYPES_COVER_THE_UNION
void BIDI_COVERS_THE_UNION
void ROW_SCOPES_COVER_THE_UNION

export const FIELD_TYPES: ReadonlySet<string> = new Set(FIELD_TYPE_LIST)
const DEVICES: ReadonlySet<string> = new Set(DEVICE_LIST)
const EVENT_NAMES: ReadonlySet<string> = new Set(EVENT_NAME_LIST)
const CONDITION_OPS: ReadonlySet<string> = new Set(CONDITION_OP_LIST)
const OPERAND_KINDS: ReadonlySet<string> = new Set(OPERAND_KIND_LIST)
const ACTION_REF_TYPES: ReadonlySet<string> = new Set(ACTION_REF_TYPE_LIST)
const BUILTIN_ACTIONS: ReadonlySet<string> = new Set(BUILTIN_ACTION_NAMES)
const BIDI: ReadonlySet<string> = new Set(BIDI_LIST)
const ROW_SCOPES: ReadonlySet<string> = new Set(ROW_SCOPE_LIST)

export const DOCUMENT_PROBLEMS = {
  'documentProblem.unsafe': 'The form document could not be read safely.',
  'documentProblem.notJson': 'A form document must contain only JSON values.',
  'documentProblem.tooLarge': 'A form document cannot contain more than {limit} JSON values.',
  'documentProblem.notObject': 'A form document must be an object.',
  'documentProblem.version': 'version is {version}, and this library writes version "1".',
  'documentProblem.settings': 'this library does not define document settings.',
  'documentProblem.needsObject': '{place} must be an object.',
  'documentProblem.needsArray': '{place} must be an array.',
  'documentProblem.needsText': '{place} must be text.',
  'documentProblem.needsString': '{place} must be a string.',
  'documentProblem.needsNumber': '{place} needs a number.',
  'documentProblem.needsYesNo': '{place} must be true or false.',
  'documentProblem.needsName': '{place} needs a name.',
  'documentProblem.needsBody': '{place} needs a body.',
  'documentProblem.needsKey': '{place} needs a string key.',
  'documentProblem.needsType': '{place} needs a string type.',
  'documentProblem.needsConditions': '{place} must hold a list of conditions.',
  'documentProblem.needsOptions': '{place} must hold a list of options.',
  'documentProblem.needsPath': '{place} must be a path the host can hold.',
  'documentProblem.noValue': '{place} is static with no value.',
  'documentProblem.notAction': '{place} is not an action.',
  'documentProblem.actionParams': '{place} has params that are not an object.',
  'documentProblem.translations':
    'translations must be an object mapping each language tag to its bundle.',
  'documentProblem.notNode': '{place} is not a component node.',
  'documentProblem.tooDeep': '{place} is nested deeper than this library will walk.',
  'documentProblem.unlisted': '{place} is {value}, which is not one of {allowed}.',
  'documentProblem.css': '{place} must be an object keyed by device.',
  'documentProblem.notRule': '{place} holds an entry that is not a rule.',
  'documentProblem.emptyKey': 'Component of type {type} has an empty key.',
  'documentProblem.emptyKeyNoType': 'Component of type unknown has an empty key.',
  'documentProblem.duplicateKey': 'Duplicate key: {key}',
  'documentProblem.key': 'Component {component}: {problem}',
  'documentProblem.dataKeyNotText':
    'Component {component} has a data key that is not text: {value}',
  'documentProblem.dataKeyEmpty': 'Component {component} has an empty data key.',
  'documentProblem.dataKey': 'Component {component} has an invalid data key: {problem}',
  'documentProblem.unknownEvent':
    'Component {component} subscribes to {event}, which is not an event this library raises.',
  'documentProblem.eventsNotLists': '{place} must map each event to an array.',
  'documentProblem.notReference': '{place} contains an entry that is not an action reference.',
  'documentProblem.referenceNoName': '{place} holds an action reference with no name.',
  'documentProblem.referenceParams':
    '{place} contains an action reference whose params are not an object.',
  'documentProblem.referenceType':
    'Component {component} references {action} as {value}, which is neither code nor builtin.',
  'documentProblem.unknownBuiltIn':
    'Component {component} references unknown built-in action {action}.',
  'documentProblem.unknownAction': 'Component {component} references undefined action {action}.',
  'documentProblem.rootChildren': 'root needs a children array, even an empty one.',
  'documentProblem.languageNames': 'every language needs a name.',
  'documentProblem.languageCodes': 'every language needs a code, as text.',
  'documentProblem.dialect': 'language {language} has a dialect that is not text.',
  'documentProblem.dialectNoCode': 'a language with no code has a dialect that is not text.',
  'documentProblem.direction':
    'language {language} is {value}, and a language reads left to right or right to left.',
  'documentProblem.directionNoCode':
    'a language with no code is {value}, and a language reads left to right or right to left.',
  'documentProblem.defaultLanguage': 'defaultLanguage {language} is not in languages.',
} as const

export const wrong = /* @__PURE__ */ problemsOf(DOCUMENT_PROBLEMS)

/** A `StructuralError` before its message is written. */
export interface DocumentProblem extends Omit<StructuralError, 'message'> {
  problem: Problem
}

export const toStructuralError = ({ problem, ...error }: DocumentProblem): StructuralError => ({
  ...error,
  message: problemText(problem),
})

/** A part of a component, before its component is named. */
const within = ({ phrase, path }: Place, said: string, step: string): Place => ({
  phrase: phrase + said,
  path: path + step,
})

/** Text, because `JSON.stringify` gives nothing for a value JSON does not have. */
const quoted = (value: unknown): string => String(JSON.stringify(value))

function inspectDocument(document: unknown): DocumentProblem[] {
  const errors: DocumentProblem[] = []
  const seen = new Set<string>()

  const malformed = (problem: Problem): void => {
    errors.push({ code: 'malformed', problem })
  }

  /** For a value outside a closed list. Only text can name a member a newer version added. */
  const unlisted = (value: unknown, problem: Problem): void => {
    const named = typeof value === 'string' && value !== ''
    errors.push({ code: named ? 'unsupported' : 'malformed', problem })
  }

  const candidate: unknown = document
  if (!isRecord(candidate)) {
    malformed(wrong('documentProblem.notObject'))
    return errors
  }

  const version = candidate['version']
  if (version !== '1') {
    const later = typeof version === 'string' && /^[1-9][0-9]*$/.test(version)
    errors.push({
      code: later ? 'unsupported' : 'malformed',
      problem: wrong('documentProblem.version', { version: quoted(version) }),
    })
  }
  if (typeof candidate['id'] !== 'string')
    malformed(wrong('documentProblem.needsText', { place: 'id' }))
  if (typeof candidate['name'] !== 'string')
    malformed(wrong('documentProblem.needsText', { place: 'name' }))

  const settings = candidate['settings']
  if (settings !== undefined) {
    if (!isRecord(settings)) {
      malformed(wrong('documentProblem.needsObject', { place: 'settings' }))
    } else if (Object.keys(settings).length > 0) {
      errors.push({ code: 'unsupported', problem: wrong('documentProblem.settings') })
    }
  }

  const actions = isRecord(candidate['actions']) ? candidate['actions'] : undefined
  if (candidate['actions'] !== undefined && !actions)
    malformed(wrong('documentProblem.needsObject', { place: 'actions' }))

  for (const [name, action] of Object.entries(actions ?? {})) {
    const at = { place: 'actions.' + name }
    if (!isRecord(action)) {
      malformed(wrong('documentProblem.notAction', at))
      continue
    }
    if (typeof action['name'] !== 'string') malformed(wrong('documentProblem.needsName', at))
    if (typeof action['body'] !== 'string') malformed(wrong('documentProblem.needsBody', at))
    if (action['params'] !== undefined && !isRecord(action['params'])) {
      malformed(wrong('documentProblem.actionParams', at))
    }
  }

  const translations = candidate['translations']
  if (!isRecord(translations)) {
    malformed(wrong('documentProblem.translations'))
  } else {
    for (const [tag, bundle] of Object.entries(translations)) {
      if (!isRecord(bundle)) {
        malformed(wrong('documentProblem.needsObject', { place: 'translations.' + tag }))
        continue
      }
      for (const [key, text] of Object.entries(bundle)) {
        if (typeof text !== 'string') {
          const place = 'translations.' + tag + '.' + key
          malformed(wrong('documentProblem.needsString', { place }))
        }
      }
    }
  }

  const visit = (value: unknown, path: string, depth = 0): void => {
    if (!isRecord(value)) {
      malformed(wrong('documentProblem.notNode', { place: path }))
      return
    }
    if (depth > MAX_TREE_DEPTH) {
      malformed(wrong('documentProblem.tooDeep', { place: path }))
      return
    }

    const key = value['key']
    const type = value['type']

    if (typeof type !== 'string') malformed(wrong('documentProblem.needsType', { place: path }))

    if (typeof key !== 'string') {
      malformed(wrong('documentProblem.needsKey', { place: path }))
    } else if (!key.trim()) {
      errors.push({
        code: 'empty-key',
        problem:
          typeof type === 'string'
            ? wrong('documentProblem.emptyKey', { type })
            : wrong('documentProblem.emptyKeyNoType'),
      })
    } else {
      if (seen.has(key)) {
        errors.push({
          code: 'duplicate-key',
          problem: wrong('documentProblem.duplicateKey', { key }),
          key,
        })
      }
      seen.add(key)

      const problem = whyKeyRefused(key)
      if (problem) {
        const named = wrong('documentProblem.key', { component: key, problem })
        errors.push({ code: 'invalid-key', problem: named, key })
      }

      // Not checked for uniqueness: two guarded fields may write one answer.
      const dataKey = value['dataKey']
      if (dataKey !== undefined && typeof dataKey !== 'string') {
        errors.push({
          code: 'invalid-data-key',
          problem: wrong('documentProblem.dataKeyNotText', {
            component: key,
            value: quoted(dataKey),
          }),
          key,
        })
      } else if (dataKey !== undefined && !dataKey.trim()) {
        errors.push({
          code: 'empty-data-key',
          problem: wrong('documentProblem.dataKeyEmpty', { component: key }),
          key,
        })
      } else if (dataKey !== undefined) {
        // A data key becomes a JSON Schema property name and a submitted payload key.
        const problem = whyKeyRefused(dataKey)
        if (problem) {
          errors.push({
            code: 'invalid-data-key',
            problem: wrong('documentProblem.dataKey', { component: key, problem }),
            key,
          })
        }
      }

      visitEvents(value['events'], key, path)
    }

    visitShape(value, typeof key === 'string' && key.trim() ? key : path, path)

    const children = value['children']
    if (children === undefined) return
    if (!Array.isArray(children)) {
      malformed(wrong('documentProblem.needsArray', { place: path + '.children' }))
      return
    }
    children.forEach((child, index) =>
      visit(child, path + '.children[' + String(index) + ']', depth + 1),
    )
  }

  const visitShape = (node: Record<string, unknown>, key: string, path: string): void => {
    const where = ({ phrase, path }: Place): { place: Place } => ({
      place: { phrase: phrase + ' on ' + key, path: key + '.' + path },
    })

    const oneOf = (value: unknown, allowed: ReadonlySet<string>, what: Place): boolean => {
      if (typeof value === 'string' && allowed.has(value)) return true
      unlisted(
        value,
        wrong('documentProblem.unlisted', {
          ...where(what),
          value: quoted(value),
          allowed: [...allowed].join(', '),
        }),
      )
      return false
    }

    const text = (value: unknown, what: Place): void => {
      if (typeof value !== 'string') malformed(wrong('documentProblem.needsText', where(what)))
    }

    const binding = (value: unknown, what: Place): void => {
      if (value === undefined) return
      if (!isRecord(value)) {
        malformed(wrong('documentProblem.needsObject', where(what)))
        return
      }
      if (!oneOf(value['kind'], BINDING_KINDS, within(what, "'s kind", '.kind'))) return

      switch (value['kind']) {
        case 'static':
          // Unconstrained on purpose: the kit decides what a static value means.
          if (!('value' in value)) malformed(wrong('documentProblem.noValue', where(what)))
          return
        case 'computed':
          text(value['expression'], within(what, "'s expression", '.expression'))
          return
        case 'i18n':
          text(value['key'], within(what, "'s key", '.key'))
          return
        case 'condition':
          condition(value['condition'], within(what, "'s condition", '.condition'))
          return
        /*
         * `condition` stays its own case: a new kind added to the union passes
         * `oneOf` and lands here, and must not be validated as a condition.
         */
        default:
          return
      }
    }

    const operand = (value: unknown, what: Place): void => {
      if (!isRecord(value)) {
        malformed(wrong('documentProblem.needsObject', where(what)))
        return
      }
      if (!oneOf(value['kind'], OPERAND_KINDS, within(what, "'s kind", '.kind'))) return

      if (value['kind'] === 'ref') {
        text(value['dataKey'], within(what, "'s data key", '.dataKey'))
        if (value['scope'] !== undefined)
          oneOf(value['scope'], ROW_SCOPES, within(what, "'s scope", '.scope'))
        return
      }
      if (value['kind'] === 'context') {
        /*
         * Non-empty, unlike other strings here: `readPath(context, '')` is always
         * undefined, so the operand reads as unanswered whatever the host supplies,
         * and `contextKeys` skips it, so `missingContext` never reports it.
         */
        const path = value['path']
        if (typeof path !== 'string' || path === '') {
          malformed(wrong('documentProblem.needsPath', where(within(what, "'s path", '.path'))))
        }
      }
      // A literal holds any JSON, including none: `{ kind: 'literal' }` reads as
      // undefined, which is what an unanswered field reads as too.
    }

    const condition = (value: unknown, what: Place, depth = 0): void => {
      if (!isRecord(value)) {
        malformed(wrong('documentProblem.needsObject', where(what)))
        return
      }

      if (depth > MAX_CONDITION_DEPTH) {
        malformed(wrong('documentProblem.tooDeep', where(what)))
        return
      }
      const op = value['op']
      if (!oneOf(op, CONDITION_OPS, within(what, "'s operator", '.op'))) return

      if (op === 'and' || op === 'or') {
        const inner = value['conditions']
        if (!Array.isArray(inner)) {
          malformed(wrong('documentProblem.needsConditions', where(what)))
          return
        }
        inner.forEach((each, i) => {
          const at = '[' + String(i) + ']'
          condition(each, within(what, at, '.conditions' + at), depth + 1)
        })
        return
      }
      if (op === 'not') {
        condition(value['condition'], within(what, "'s inner condition", '.condition'), depth + 1)
        return
      }
      if (op === 'in' || op === 'notIn') {
        operand(value['value'], within(what, "'s subject", '.value'))
        if (!Array.isArray(value['options'])) {
          malformed(wrong('documentProblem.needsOptions', where(what)))
        }
        return
      }
      if (
        op === 'eq' ||
        op === 'ne' ||
        op === 'gt' ||
        op === 'gte' ||
        op === 'lt' ||
        op === 'lte'
      ) {
        operand(value['left'], within(what, "'s left side", '.left'))
        operand(value['right'], within(what, "'s right side", '.right'))
        return
      }
      operand(value['value'], within(what, "'s subject", '.value'))
    }

    const props = node['props']
    if (!isRecord(props)) {
      malformed(wrong('documentProblem.needsObject', { place: path + '.props' }))
    } else {
      for (const [name, value] of Object.entries(props))
        binding(value, { phrase: 'property ' + name, path: 'props.' + name })
    }

    binding(node['renderWhen'], { phrase: 'renderWhen', path: 'renderWhen' })

    const css = node['css']
    if (css !== undefined) {
      if (!isRecord(css)) {
        malformed(wrong('documentProblem.css', where({ phrase: 'css', path: 'css' })))
      } else {
        for (const [device, declarations] of Object.entries(css)) {
          oneOf(device, DEVICES, { phrase: 'a css device', path: 'css' })
          /*
           * Text only. Safety is `safeDeclarations`' job at render time: refusing
           * unsafe CSS here would stop the Style tab opening the document to fix it.
           */
          text(declarations, { phrase: 'the css for ' + device, path: 'css.' + device })
        }
      }
    }

    const schema = node['schema']
    if (schema === undefined) return
    if (!isRecord(schema)) {
      malformed(wrong('documentProblem.needsObject', { place: path + '.schema' }))
      return
    }

    oneOf(schema['type'], FIELD_TYPES, { phrase: "the field's data type", path: 'schema.type' })
    if (schema['autoValidate'] !== undefined && typeof schema['autoValidate'] !== 'boolean') {
      const what = { phrase: 'autoValidate', path: 'schema.autoValidate' }
      malformed(wrong('documentProblem.needsYesNo', where(what)))
    }

    const validations = schema['validations']
    if (validations === undefined) return
    if (!Array.isArray(validations)) {
      malformed(wrong('documentProblem.needsArray', { place: path + '.schema.validations' }))
      return
    }

    for (const [index, rule] of validations.entries()) {
      if (!isRecord(rule)) {
        malformed(wrong('documentProblem.notRule', { place: path + '.schema.validations' }))
        continue
      }

      const at = 'schema.validations[' + String(index) + ']'
      const named: Place = { phrase: 'rule ' + quoted(rule['key']), path: at }
      if (!oneOf(rule['key'], RULE_KEYS, { phrase: 'a rule key', path: at + '.key' })) continue

      /*
       * A wrong parameter type does not say so at run time: a bound that is not
       * a number, or a `pattern` that is not text, fails every answer that is not empty.
       */
      const k = rule['key']
      if (
        k === 'minLength' ||
        k === 'maxLength' ||
        k === 'minItems' ||
        k === 'maxItems' ||
        k === 'min' ||
        k === 'max'
      ) {
        if (typeof rule['value'] !== 'number') {
          malformed(wrong('documentProblem.needsNumber', where(named)))
        }
      } else if (k === 'pattern') {
        text(rule['value'], within(named, "'s pattern", '.value'))
      } else if (k === 'matches' || k === 'after') {
        text(rule['field'], within(named, "'s field", '.field'))
        if (rule['scope'] !== undefined)
          oneOf(rule['scope'], ROW_SCOPES, within(named, "'s scope", '.scope'))
      } else if (k === 'custom') {
        text(rule['expression'], within(named, "'s expression", '.expression'))
      }

      if (rule['message'] !== undefined) {
        const message = within(named, "'s message", '.message')
        if (typeof rule['message'] === 'string') text(rule['message'], message)
        else binding(rule['message'], message)
      }
      binding(rule['when'], within(named, "'s guard", '.when'))
    }
  }

  const visitEvents = (events: unknown, key: string, path: string): void => {
    if (events === undefined) return
    const at = { place: path + '.events' }
    if (!isRecord(events)) {
      malformed(wrong('documentProblem.needsObject', at))
      return
    }

    for (const [event, refs] of Object.entries(events)) {
      if (!EVENT_NAMES.has(event)) {
        unlisted(
          event,
          wrong('documentProblem.unknownEvent', { component: key, event: quoted(event) }),
        )
        continue
      }
      if (!Array.isArray(refs)) {
        malformed(wrong('documentProblem.eventsNotLists', at))
        continue
      }
      for (const ref of refs) {
        if (!isRecord(ref)) {
          malformed(wrong('documentProblem.notReference', at))
          continue
        }
        const name = ref['name']
        if (typeof name !== 'string') {
          malformed(wrong('documentProblem.referenceNoName', at))
          continue
        }
        if (ref['params'] !== undefined && !isRecord(ref['params'])) {
          malformed(wrong('documentProblem.referenceParams', at))
        }
        if (!ACTION_REF_TYPES.has(ref['type'] as string)) {
          unlisted(
            ref['type'],
            wrong('documentProblem.referenceType', {
              component: key,
              action: name,
              value: quoted(ref['type']),
            }),
          )
          continue
        }
        if (ref['type'] === 'builtin') {
          if (!BUILTIN_ACTIONS.has(name)) {
            const values = { component: key, action: name }
            unlisted(name, wrong('documentProblem.unknownBuiltIn', values))
          }
          continue
        }
        // Own keys only: a plain lookup finds `Object.prototype.toString`.
        if (!actions || !Object.hasOwn(actions, name)) {
          errors.push({
            code: 'unknown-action',
            problem: wrong('documentProblem.unknownAction', { component: key, action: name }),
            key,
          })
        }
      }
    }
  }

  visit(candidate['root'], 'root')

  const rootNode = candidate['root']
  if (isRecord(rootNode)) {
    // A node is a container only while it has a children array; insertNode adds nothing to one without.
    if (rootNode['children'] === undefined) {
      malformed(wrong('documentProblem.rootChildren'))
    }
    for (const found of rowScopeProblems(rootNode as unknown as ComponentNode)) {
      errors.push({ code: 'row-scope', ...found })
    }
  }

  const languages = candidate['languages']
  if (!Array.isArray(languages)) {
    malformed(wrong('documentProblem.needsArray', { place: 'languages' }))
    return errors
  }

  const tags = languages.map((language) => {
    if (!isRecord(language)) return undefined
    const code = language['code']
    const named = typeof code === 'string' && code !== '' ? { language: code } : undefined

    // What `isLanguage` refuses, this refuses: a language it dropped would load and then not exist.
    if (language['dialect'] !== undefined && typeof language['dialect'] !== 'string') {
      malformed(
        named ? wrong('documentProblem.dialect', named) : wrong('documentProblem.dialectNoCode'),
      )
    }
    if (typeof language['name'] !== 'string') malformed(wrong('documentProblem.languageNames'))
    if (!BIDI.has(language['bidi'] as string)) {
      const value = quoted(language['bidi'])
      unlisted(
        language['bidi'],
        named
          ? wrong('documentProblem.direction', { ...named, value })
          : wrong('documentProblem.directionNoCode', { value }),
      )
    }
    return named ? languageTag(language as unknown as Language) : undefined
  })

  if (tags.some((tag) => tag === undefined)) malformed(wrong('documentProblem.languageCodes'))

  const named = tags.filter((tag): tag is string => tag !== undefined)

  if (!named.includes(candidate['defaultLanguage'] as string)) {
    errors.push({
      code: 'unknown-language',
      problem: wrong('documentProblem.defaultLanguage', {
        language: String(candidate['defaultLanguage']),
      }),
    })
  }

  return errors
}

/** Never throws, even on unreadable objects. */
export function documentProblems(document: unknown): DocumentProblem[] {
  try {
    return inspectDocument(document)
  } catch {
    return [{ code: 'malformed', problem: wrong('documentProblem.unsafe') }]
  }
}

/** Never throws, even on unreadable objects. */
export function validateDocument(document: unknown): StructuralError[] {
  return documentProblems(document).map(toStructuralError)
}
